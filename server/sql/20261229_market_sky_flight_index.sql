-- Apply once to support flight cursor queries.
ALTER TABLE market_sky_bird ADD INDEX idx_market_sky_bird_status_id (status,id);
