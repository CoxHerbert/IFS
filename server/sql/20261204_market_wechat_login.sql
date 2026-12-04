-- Upgrade market accounts for automatic WeChat mini-program login and phone binding.
SET @wx_openid_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND COLUMN_NAME='wechat_openid');
SET @wx_openid_ddl := IF(@wx_openid_exists=0,
 'ALTER TABLE market_account ADD COLUMN wechat_openid VARCHAR(100) NULL COMMENT ''微信小程序 OpenID''',
 'SELECT 1');
PREPARE wx_openid_stmt FROM @wx_openid_ddl;
EXECUTE wx_openid_stmt;
DEALLOCATE PREPARE wx_openid_stmt;

SET @wx_unionid_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND COLUMN_NAME='wechat_unionid');
SET @wx_unionid_ddl := IF(@wx_unionid_exists=0,
 'ALTER TABLE market_account ADD COLUMN wechat_unionid VARCHAR(100) NULL COMMENT ''微信 UnionID''',
 'SELECT 1');
PREPARE wx_unionid_stmt FROM @wx_unionid_ddl;
EXECUTE wx_unionid_stmt;
DEALLOCATE PREPARE wx_unionid_stmt;

SET @wx_phone_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND COLUMN_NAME='wechat_phone');
SET @wx_phone_ddl := IF(@wx_phone_exists=0,
 'ALTER TABLE market_account ADD COLUMN wechat_phone VARCHAR(30) NOT NULL DEFAULT '''' COMMENT ''微信授权绑定手机号''',
 'SELECT 1');
PREPARE wx_phone_stmt FROM @wx_phone_ddl;
EXECUTE wx_phone_stmt;
DEALLOCATE PREPARE wx_phone_stmt;

SET @wx_openid_index_exists := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND INDEX_NAME='uk_market_account_wechat_openid');
SET @wx_openid_index_ddl := IF(@wx_openid_index_exists=0,
 'ALTER TABLE market_account ADD UNIQUE INDEX uk_market_account_wechat_openid (wechat_openid)',
 'SELECT 1');
PREPARE wx_openid_index_stmt FROM @wx_openid_index_ddl;
EXECUTE wx_openid_index_stmt;
DEALLOCATE PREPARE wx_openid_index_stmt;
