#![no_std]
//! HawQ prediction market.
//!
//! Anyone can open a yes/no market. Bettors stake a token (native XLM on testnet) on either side.
//! After the end time, the market's resolver names the winning side. Winners share the whole pool
//! in proportion to their stake.
//!
//! Guards on the resolver, who is a trusted party (this is not a decentralised oracle):
//! * only the resolver chosen when the market was opened can resolve it,
//! * not before the end time, and only once,
//! * if the resolver never acts, anyone can void the market after a grace period and every bettor
//!   gets their stake back,
//! * a market where nobody backed the winning side is voided automatically, so no funds are stuck.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env, String,
};

/// Time the resolver has after the end time before anyone may void the market.
pub const RESOLVER_GRACE_SECS: u64 = 7 * 24 * 60 * 60;
const MAX_QUESTION_BYTES: u32 = 200;
const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
const TTL_EXTEND_TO: u32 = 60 * DAY_IN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    MarketNotFound = 3,
    InvalidAmount = 4,
    InvalidEndTime = 5,
    InvalidQuestion = 6,
    BettingClosed = 7,
    NotOpen = 8,
    TooEarly = 9,
    NothingToClaim = 10,
    NotSettled = 11,
    GracePeriodActive = 12,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Open,
    /// The winning side was named. `yes_won` on the market says which.
    Resolved,
    /// Everyone can take their stake back.
    Voided,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Market {
    pub question: String,
    pub creator: Address,
    pub resolver: Address,
    pub end_time: u64,
    pub status: Status,
    pub yes_won: bool,
    pub yes_pool: i128,
    pub no_pool: i128,
}

#[contracttype]
enum Key {
    Token,
    Count,
    Market(u32),
    /// Stake of one bettor on one side of one market.
    Stake(u32, Address, bool),
}

#[contractevent]
pub struct Created {
    #[topic]
    pub market_id: u32,
    pub end_time: u64,
}

#[contractevent]
pub struct Bet {
    #[topic]
    pub market_id: u32,
    pub bettor: Address,
    pub yes: bool,
    pub amount: i128,
}

#[contractevent]
pub struct Resolved {
    #[topic]
    pub market_id: u32,
    pub yes_won: bool,
    pub voided: bool,
}

#[contractevent]
pub struct Voided {
    #[topic]
    pub market_id: u32,
}

#[contractevent]
pub struct Claimed {
    #[topic]
    pub market_id: u32,
    pub bettor: Address,
    pub amount: i128,
}

#[contract]
pub struct PredictionMarket;

fn token_address(env: &Env) -> Result<Address, Error> {
    env.storage().instance().get(&Key::Token).ok_or(Error::NotInitialized)
}

fn load_market(env: &Env, id: u32) -> Result<Market, Error> {
    let key = Key::Market(id);
    let market: Market = env.storage().persistent().get(&key).ok_or(Error::MarketNotFound)?;
    env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
    Ok(market)
}

fn save_market(env: &Env, id: u32, market: &Market) {
    let key = Key::Market(id);
    env.storage().persistent().set(&key, market);
    env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn stake_of(env: &Env, id: u32, who: &Address, yes: bool) -> i128 {
    env.storage().persistent().get(&Key::Stake(id, who.clone(), yes)).unwrap_or(0)
}

fn set_stake(env: &Env, id: u32, who: &Address, yes: bool, amount: i128) {
    let key = Key::Stake(id, who.clone(), yes);
    if amount == 0 {
        env.storage().persistent().remove(&key);
    } else {
        env.storage().persistent().set(&key, &amount);
        env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
    }
}

#[contractimpl]
impl PredictionMarket {
    /// One-time setup: the token that bets are placed in.
    pub fn init(env: Env, token: Address) -> Result<(), Error> {
        if env.storage().instance().has(&Key::Token) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage().instance().set(&Key::Token, &token);
        env.storage().instance().set(&Key::Count, &0u32);
        Ok(())
    }

    /// Open a market. `resolver` is the only address that can name the winner.
    pub fn create_market(
        env: Env,
        creator: Address,
        question: String,
        end_time: u64,
        resolver: Address,
    ) -> Result<u32, Error> {
        creator.require_auth();
        token_address(&env)?;
        if question.len() == 0 || question.len() > MAX_QUESTION_BYTES {
            return Err(Error::InvalidQuestion);
        }
        if end_time <= env.ledger().timestamp() {
            return Err(Error::InvalidEndTime);
        }
        let id: u32 = env.storage().instance().get(&Key::Count).unwrap_or(0);
        let market = Market {
            question,
            creator,
            resolver,
            end_time,
            status: Status::Open,
            yes_won: false,
            yes_pool: 0,
            no_pool: 0,
        };
        save_market(&env, id, &market);
        env.storage().instance().set(&Key::Count, &(id + 1));
        env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        Created { market_id: id, end_time }.publish(&env);
        Ok(id)
    }

    /// Stake `amount` on yes or no. Open until the end time.
    pub fn bet(env: Env, market_id: u32, bettor: Address, yes: bool, amount: i128) -> Result<(), Error> {
        bettor.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let mut market = load_market(&env, market_id)?;
        if market.status != Status::Open {
            return Err(Error::NotOpen);
        }
        if env.ledger().timestamp() >= market.end_time {
            return Err(Error::BettingClosed);
        }
        // Take the funds first. If this fails, nothing below is recorded.
        let token = token_address(&env)?;
        token::Client::new(&env, &token).transfer(&bettor, &env.current_contract_address(), &amount);

        if yes {
            market.yes_pool = market.yes_pool.checked_add(amount).ok_or(Error::InvalidAmount)?;
        } else {
            market.no_pool = market.no_pool.checked_add(amount).ok_or(Error::InvalidAmount)?;
        }
        save_market(&env, market_id, &market);
        let stake = stake_of(&env, market_id, &bettor, yes).checked_add(amount).ok_or(Error::InvalidAmount)?;
        set_stake(&env, market_id, &bettor, yes, stake);
        Bet { market_id, bettor, yes, amount }.publish(&env);
        Ok(())
    }

    /// The resolver names the winning side. Only after the end time and only once.
    /// If nobody backed the winning side the market is voided instead, so no funds get stuck.
    pub fn resolve(env: Env, market_id: u32, yes_won: bool) -> Result<(), Error> {
        let mut market = load_market(&env, market_id)?;
        market.resolver.require_auth();
        if market.status != Status::Open {
            return Err(Error::NotOpen);
        }
        if env.ledger().timestamp() < market.end_time {
            return Err(Error::TooEarly);
        }
        let winning_pool = if yes_won { market.yes_pool } else { market.no_pool };
        if winning_pool == 0 {
            market.status = Status::Voided;
        } else {
            market.status = Status::Resolved;
            market.yes_won = yes_won;
        }
        let status = market.status;
        save_market(&env, market_id, &market);
        Resolved { market_id, yes_won, voided: status == Status::Voided }.publish(&env);
        Ok(())
    }

    /// If the resolver never acted, anyone can void the market after the grace period.
    pub fn void_if_unresolved(env: Env, market_id: u32) -> Result<(), Error> {
        let mut market = load_market(&env, market_id)?;
        if market.status != Status::Open {
            return Err(Error::NotOpen);
        }
        if env.ledger().timestamp() < market.end_time.saturating_add(RESOLVER_GRACE_SECS) {
            return Err(Error::GracePeriodActive);
        }
        market.status = Status::Voided;
        save_market(&env, market_id, &market);
        Voided { market_id }.publish(&env);
        Ok(())
    }

    /// Take winnings (resolved market) or your stake back (voided market). Returns the amount paid.
    pub fn claim(env: Env, market_id: u32, bettor: Address) -> Result<i128, Error> {
        bettor.require_auth();
        let market = load_market(&env, market_id)?;
        let payout = match market.status {
            Status::Open => return Err(Error::NotSettled),
            Status::Voided => {
                let yes = stake_of(&env, market_id, &bettor, true);
                let no = stake_of(&env, market_id, &bettor, false);
                set_stake(&env, market_id, &bettor, true, 0);
                set_stake(&env, market_id, &bettor, false, 0);
                yes + no
            }
            Status::Resolved => {
                let stake = stake_of(&env, market_id, &bettor, market.yes_won);
                let winning_pool = if market.yes_won { market.yes_pool } else { market.no_pool };
                let total = market.yes_pool + market.no_pool;
                set_stake(&env, market_id, &bettor, market.yes_won, 0);
                // Rounds down, so the payouts can never add up to more than the pool.
                stake.checked_mul(total).ok_or(Error::InvalidAmount)? / winning_pool
            }
        };
        if payout == 0 {
            return Err(Error::NothingToClaim);
        }
        let token = token_address(&env)?;
        token::Client::new(&env, &token).transfer(&env.current_contract_address(), &bettor, &payout);
        Claimed { market_id, bettor, amount: payout }.publish(&env);
        Ok(payout)
    }

    pub fn get_market(env: Env, market_id: u32) -> Result<Market, Error> {
        load_market(&env, market_id)
    }

    pub fn get_stake(env: Env, market_id: u32, bettor: Address, yes: bool) -> i128 {
        stake_of(&env, market_id, &bettor, yes)
    }

    pub fn market_count(env: Env) -> u32 {
        env.storage().instance().get(&Key::Count).unwrap_or(0)
    }
}

#[cfg(test)]
mod test;
