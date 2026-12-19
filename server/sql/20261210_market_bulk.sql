-- Adds cargo type support for bulk freight listings.
SET @market_has_cargo_type=(
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_listing' AND COLUMN_NAME='cargo_type'
);
SET @market_ddl=IF(@market_has_cargo_type=0,
  'ALTER TABLE market_listing ADD COLUMN cargo_type VARCHAR(12) NOT NULL DEFAULT ''container'' AFTER kind',
  'SELECT 1'
);
PREPARE market_stmt FROM @market_ddl;
EXECUTE market_stmt;
DEALLOCATE PREPARE market_stmt;
ALTER TABLE market_listing MODIFY COLUMN quantity DECIMAL(12,3) NOT NULL;
