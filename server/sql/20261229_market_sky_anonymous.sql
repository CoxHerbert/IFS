-- Apply once before deploying anonymous sky endpoints. Existing artwork and likes are preserved.
ALTER TABLE market_sky_bird
 MODIFY COLUMN account_id BIGINT NULL DEFAULT NULL,
 ADD COLUMN visitor_id CHAR(36) NULL,
 ADD KEY idx_market_sky_bird_visitor(visitor_id);
CREATE TABLE IF NOT EXISTS market_sky_bird_visitor_like (
 bird_id BIGINT NOT NULL,
 visitor_id CHAR(36) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(bird_id,visitor_id),
 CONSTRAINT fk_sky_visitor_like_bird FOREIGN KEY(bird_id) REFERENCES market_sky_bird(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
