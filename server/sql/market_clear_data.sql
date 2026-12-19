-- DANGER: This script permanently deletes all market business data and
-- all sys_user rows registered by the market app. Review the target database
-- before running. It does not drop tables or clear market configuration,
-- dictionaries, or admin menus.

START TRANSACTION;

-- Delete dependent records before their parent rows.
DELETE FROM market_feedback;
DELETE FROM market_contact_request;
DELETE FROM market_report;
DELETE FROM market_listing;

-- Market login accounts are also represented in the system user table.
DELETE FROM sys_user WHERE registration_source = 'market';
DELETE FROM market_account;

COMMIT;

-- Reset business table ID counters after the data transaction has committed.
ALTER TABLE market_feedback AUTO_INCREMENT = 1;
ALTER TABLE market_contact_request AUTO_INCREMENT = 1;
ALTER TABLE market_report AUTO_INCREMENT = 1;
ALTER TABLE market_listing AUTO_INCREMENT = 1;
ALTER TABLE market_account AUTO_INCREMENT = 1;
