-- Share telemetry records user initiated share flows. It is not a reward ledger.
CREATE TABLE IF NOT EXISTS bead_share_event (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 account_id BIGINT NOT NULL,
 page VARCHAR(80) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_bead_share_account_created(account_id, created_at),
 CONSTRAINT fk_bead_share_account FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Ad-free access is granted separately from sharing. There is no client grant API.
CREATE TABLE IF NOT EXISTS bead_ad_free_entitlement (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 account_id BIGINT NOT NULL,
 source VARCHAR(24) NOT NULL COMMENT 'verified_reward, purchase, admin',
 starts_at DATETIME NOT NULL,
 expires_at DATETIME NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_bead_ad_free_account_period(account_id, starts_at, expires_at),
 CONSTRAINT fk_bead_ad_free_account FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
