#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger, MockAuth, MockAuthInvoke},
    token::{StellarAssetClient, TokenClient},
    Address, Env, IntoVal, String,
};

struct Setup<'a> {
    env: Env,
    market: PredictionMarketClient<'a>,
    token: TokenClient<'a>,
    contract_id: Address,
    resolver: Address,
    creator: Address,
}

const START: u64 = 1_000;
const END: u64 = 2_000;

fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(START);

    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token = TokenClient::new(&env, &sac.address());

    let contract_id = env.register(PredictionMarket, ());
    let market = PredictionMarketClient::new(&env, &contract_id);
    market.init(&sac.address());

    Setup {
        resolver: Address::generate(&env),
        creator: Address::generate(&env),
        env,
        market,
        token,
        contract_id,
    }
}

fn funded(s: &Setup, amount: i128) -> Address {
    let who = Address::generate(&s.env);
    StellarAssetClient::new(&s.env, &s.token.address).mint(&who, &amount);
    who
}

fn open(s: &Setup) -> u32 {
    s.market.create_market(
        &s.creator,
        &String::from_str(&s.env, "Will XLM close above $0.20 on Friday?"),
        &END,
        &s.resolver,
    )
}

fn at(s: &Setup, t: u64) {
    s.env.ledger().set_timestamp(t);
}

#[test]
fn winners_split_the_whole_pool_in_proportion_to_their_stake() {
    let s = setup();
    let id = open(&s);
    let (a, b, c) = (funded(&s, 1_000), funded(&s, 1_000), funded(&s, 1_000));
    s.market.bet(&id, &a, &true, &100);
    s.market.bet(&id, &b, &true, &300);
    s.market.bet(&id, &c, &false, &600); // pool 1000, yes side 400

    at(&s, END);
    s.market.resolve(&id, &true);

    assert_eq!(s.market.claim(&id, &a), 250); // 100 / 400 * 1000
    assert_eq!(s.market.claim(&id, &b), 750); // 300 / 400 * 1000
    assert_eq!(s.token.balance(&s.contract_id), 0);
    assert_eq!(s.token.balance(&a), 1_000 - 100 + 250);
    assert_eq!(s.token.balance(&c), 1_000 - 600); // the loser gets nothing back
    assert_eq!(s.market.try_claim(&id, &c), Err(Ok(Error::NothingToClaim)));
}

#[test]
fn payouts_never_add_up_to_more_than_the_pool() {
    let s = setup();
    let id = open(&s);
    let bettors: std::vec::Vec<Address> = (0..3).map(|_| funded(&s, 100)).collect();
    for b in &bettors {
        s.market.bet(&id, b, &true, &1);
    }
    let loser = funded(&s, 100);
    s.market.bet(&id, &loser, &false, &1); // pool 4, winning pool 3: each payout rounds down to 1
    at(&s, END);
    s.market.resolve(&id, &true);
    let paid: i128 = bettors.iter().map(|b| s.market.claim(&id, b)).sum();
    assert!(paid <= 4);
    assert_eq!(s.token.balance(&s.contract_id), 4 - paid); // only rounding dust is left over
}

#[test]
fn a_claim_can_only_be_made_once() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    let b = funded(&s, 100);
    s.market.bet(&id, &a, &true, &50);
    s.market.bet(&id, &b, &false, &50);
    at(&s, END);
    s.market.resolve(&id, &true);
    assert_eq!(s.market.claim(&id, &a), 100);
    assert_eq!(s.market.try_claim(&id, &a), Err(Ok(Error::NothingToClaim)));
}

#[test]
fn nothing_can_be_claimed_before_the_market_is_settled() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    s.market.bet(&id, &a, &true, &50);
    assert_eq!(s.market.try_claim(&id, &a), Err(Ok(Error::NotSettled)));
}

#[test]
fn betting_closes_at_the_end_time() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    at(&s, END - 1);
    s.market.bet(&id, &a, &true, &10);
    at(&s, END);
    assert_eq!(s.market.try_bet(&id, &a, &true, &10), Err(Ok(Error::BettingClosed)));
}

#[test]
fn the_resolver_cannot_resolve_early() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    s.market.bet(&id, &a, &true, &10);
    at(&s, END - 1);
    assert_eq!(s.market.try_resolve(&id, &true), Err(Ok(Error::TooEarly)));
}

#[test]
fn a_market_can_only_be_resolved_once() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    let b = funded(&s, 100);
    s.market.bet(&id, &a, &true, &10);
    s.market.bet(&id, &b, &false, &10);
    at(&s, END);
    s.market.resolve(&id, &true);
    assert_eq!(s.market.try_resolve(&id, &false), Err(Ok(Error::NotOpen)));
    assert!(s.market.get_market(&id).yes_won);
}

#[test]
fn only_the_resolver_can_resolve() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    s.market.bet(&id, &a, &true, &10);
    at(&s, END);

    // Authorise the call as someone who is not the resolver.
    let attacker = Address::generate(&s.env);
    s.env.mock_auths(&[MockAuth {
        address: &attacker,
        invoke: &MockAuthInvoke {
            contract: &s.contract_id,
            fn_name: "resolve",
            args: (id, true).into_val(&s.env),
            sub_invokes: &[],
        },
    }]);
    assert!(s.market.try_resolve(&id, &true).is_err());
    assert_eq!(s.market.get_market(&id).status, Status::Open);

    // The real resolver can.
    s.env.mock_auths(&[MockAuth {
        address: &s.resolver,
        invoke: &MockAuthInvoke {
            contract: &s.contract_id,
            fn_name: "resolve",
            args: (id, true).into_val(&s.env),
            sub_invokes: &[],
        },
    }]);
    s.market.resolve(&id, &true);
    assert_eq!(s.market.get_market(&id).status, Status::Resolved);
}

#[test]
fn a_market_with_no_bets_on_the_winning_side_is_voided_and_refunded() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    s.market.bet(&id, &a, &false, &40);
    at(&s, END);
    s.market.resolve(&id, &true); // nobody bet yes
    assert_eq!(s.market.get_market(&id).status, Status::Voided);
    assert_eq!(s.market.claim(&id, &a), 40);
    assert_eq!(s.token.balance(&a), 100);
}

#[test]
fn anyone_can_void_after_the_grace_period_and_everyone_is_refunded() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    let b = funded(&s, 100);
    s.market.bet(&id, &a, &true, &30);
    s.market.bet(&id, &b, &false, &70);

    at(&s, END + RESOLVER_GRACE_SECS - 1);
    assert_eq!(s.market.try_void_if_unresolved(&id), Err(Ok(Error::GracePeriodActive)));

    at(&s, END + RESOLVER_GRACE_SECS);
    s.market.void_if_unresolved(&id);
    assert_eq!(s.market.claim(&id, &a), 30);
    assert_eq!(s.market.claim(&id, &b), 70);
    assert_eq!(s.token.balance(&s.contract_id), 0);
}

#[test]
fn a_resolved_market_cannot_be_voided() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    let b = funded(&s, 100);
    s.market.bet(&id, &a, &true, &10);
    s.market.bet(&id, &b, &false, &10);
    at(&s, END);
    s.market.resolve(&id, &true);
    at(&s, END + RESOLVER_GRACE_SECS + 1);
    assert_eq!(s.market.try_void_if_unresolved(&id), Err(Ok(Error::NotOpen)));
}

#[test]
fn bets_and_markets_are_validated() {
    let s = setup();
    let id = open(&s);
    let a = funded(&s, 100);
    assert_eq!(s.market.try_bet(&id, &a, &true, &0), Err(Ok(Error::InvalidAmount)));
    assert_eq!(s.market.try_bet(&id, &a, &true, &-5), Err(Ok(Error::InvalidAmount)));
    assert_eq!(s.market.try_bet(&99, &a, &true, &5), Err(Ok(Error::MarketNotFound)));
    let q = String::from_str(&s.env, "x");
    assert_eq!(
        s.market.try_create_market(&s.creator, &q, &START, &s.resolver),
        Err(Ok(Error::InvalidEndTime))
    );
    let empty = String::from_str(&s.env, "");
    assert_eq!(
        s.market.try_create_market(&s.creator, &empty, &END, &s.resolver),
        Err(Ok(Error::InvalidQuestion))
    );
}

#[test]
fn a_bet_without_funds_is_rejected_and_not_recorded() {
    let s = setup();
    let id = open(&s);
    let broke = Address::generate(&s.env); // holds no tokens
    assert!(s.market.try_bet(&id, &broke, &true, &10).is_err());
    let m = s.market.get_market(&id);
    assert_eq!(m.yes_pool + m.no_pool, 0);
}

#[test]
fn init_can_only_run_once() {
    let s = setup();
    assert_eq!(s.market.try_init(&s.token.address), Err(Ok(Error::AlreadyInitialized)));
}
