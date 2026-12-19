CREATE TABLE IF NOT EXISTS market_account (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 login VARCHAR(60) NOT NULL UNIQUE,
 password_hash VARCHAR(100) NOT NULL,
 account_type VARCHAR(16) NOT NULL DEFAULT 'personal',
 company VARCHAR(100) NOT NULL DEFAULT '', contact VARCHAR(60) NOT NULL DEFAULT '',
 wechat VARCHAR(60) NOT NULL DEFAULT '', phone VARCHAR(30) NOT NULL DEFAULT '',
 license VARCHAR(40) NOT NULL DEFAULT '', verification VARCHAR(16) NOT NULL DEFAULT 'pending',
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Existing accounts default to personal; enterprise information remains optional.
SET @account_type_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND COLUMN_NAME='account_type');
SET @account_type_ddl := IF(@account_type_exists=0,
 'ALTER TABLE market_account ADD COLUMN account_type VARCHAR(16) NOT NULL DEFAULT ''personal'' COMMENT ''账号类型 personal个人 enterprise企业''',
 'SELECT 1');
PREPARE account_type_stmt FROM @account_type_ddl;
EXECUTE account_type_stmt;
DEALLOCATE PREPARE account_type_stmt;

SET @auto_contact_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='market_account' AND COLUMN_NAME='auto_approve_contact');
SET @auto_contact_ddl := IF(@auto_contact_exists=0,
 'ALTER TABLE market_account ADD COLUMN auto_approve_contact TINYINT(1) NOT NULL DEFAULT 1 COMMENT ''自动通过联系方式申请''',
 'SELECT 1');
PREPARE auto_contact_stmt FROM @auto_contact_ddl;
EXECUTE auto_contact_stmt;
DEALLOCATE PREPARE auto_contact_stmt;

-- Identify where each system user account was registered. Existing users are admin-side by default.
SET @source_column_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='sys_user' AND COLUMN_NAME='registration_source');
SET @source_column_ddl := IF(@source_column_exists=0,
 'ALTER TABLE sys_user ADD COLUMN registration_source VARCHAR(20) NOT NULL DEFAULT ''admin'' COMMENT ''注册来源（admin管理端 market海运用户端）''',
 'SELECT 1');
PREPARE source_column_stmt FROM @source_column_ddl;
EXECUTE source_column_stmt;
DEALLOCATE PREPARE source_column_stmt;

-- Bring forward existing market accounts so they also appear in the system user list.
INSERT INTO sys_user(user_name,nick_name,user_type,sex,password,status,del_flag,registration_source,create_by,create_time,update_by,update_time,remark)
SELECT a.login,LEFT(COALESCE(NULLIF(a.contact,''),a.login),30),'00','2',a.password_hash,'0','0','market','market',a.created,'market',a.created,'海运供需用户'
FROM market_account a
WHERE CHAR_LENGTH(a.login)<=30 AND NOT EXISTS(SELECT 1 FROM sys_user u WHERE u.user_name=a.login);
UPDATE sys_user u JOIN market_account a ON a.login=u.user_name SET u.registration_source='market',u.password=a.password_hash WHERE u.registration_source<>'market';
CREATE TABLE IF NOT EXISTS market_listing (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, account_id BIGINT NOT NULL,
 kind VARCHAR(10) NOT NULL, cargo_type VARCHAR(12) NOT NULL DEFAULT 'container', origin VARCHAR(60) NOT NULL, destination VARCHAR(60) NOT NULL,
 carrier VARCHAR(60) NOT NULL DEFAULT '', container VARCHAR(10) NOT NULL, quantity DECIMAL(12,3) NOT NULL,
 price DECIMAL(12,2) NULL, sailing DATE NULL, expires DATE NOT NULL, note VARCHAR(300) NOT NULL DEFAULT '',
 status VARCHAR(16) NOT NULL DEFAULT 'pending', created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_market_hall(status,expires,origin,destination), INDEX idx_market_owner(account_id),
 FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS market_report (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, listing_id BIGINT NOT NULL, account_id BIGINT NOT NULL,
 reason VARCHAR(300) NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uk_market_report(listing_id,account_id),
 FOREIGN KEY(listing_id) REFERENCES market_listing(id), FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS market_setting (
 setting_key VARCHAR(64) PRIMARY KEY,
 setting_value VARCHAR(100) NOT NULL,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO market_setting(setting_key,setting_value) VALUES('contact_request_mode','auto')
 ON DUPLICATE KEY UPDATE setting_key=VALUES(setting_key);

CREATE TABLE IF NOT EXISTS market_contact_request (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 listing_id BIGINT NOT NULL,
 requester_id BIGINT NOT NULL,
 owner_id BIGINT NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uk_market_contact_request(listing_id,requester_id),
 KEY idx_market_contact_request_status(status),
 FOREIGN KEY(listing_id) REFERENCES market_listing(id),
 FOREIGN KEY(requester_id) REFERENCES market_account(id),
 FOREIGN KEY(owner_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS market_feedback (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 account_id BIGINT NOT NULL,
 category VARCHAR(20) NOT NULL,
 content VARCHAR(1000) NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_market_feedback_status(status),
 FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Let MySQL allocate menu IDs; rerunnable without reserving IDs from other modules.
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '海运供需',0,8,'market',NULL,1,0,'M','0','0','','international','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE path='market' AND parent_id=0);
SET @market_parent=(SELECT menu_id FROM sys_menu WHERE path='market' AND parent_id=0 LIMIT 1);
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '供需工作台',@market_parent,1,'workbench','market/index',1,0,'C','0','0','market:listing:list','dashboard','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:listing:list');
-- Upgrade installs that previously had these permissions as buttons under the single workbench.
UPDATE sys_menu SET menu_type='C',path='reports',component='market/reports/index',menu_name='举报管理',parent_id=@market_parent,order_num=2,icon='documentation' WHERE perms='market:report:list';
UPDATE sys_menu SET menu_type='C',path='accounts',component='market/accounts/index',menu_name='账号管理',parent_id=@market_parent,order_num=3,icon='peoples' WHERE perms='market:account:list';
UPDATE sys_menu SET menu_type='C',path='contact-requests',component='market/contact-requests/index',menu_name='联系申请',parent_id=@market_parent,order_num=4,icon='message' WHERE perms='market:contact:list';
UPDATE sys_menu SET menu_type='C',path='feedback',component='market/feedback/index',menu_name='问题反馈',parent_id=@market_parent,order_num=5,icon='message' WHERE perms='market:feedback:list';
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '举报管理',@market_parent,2,'reports','market/reports/index',1,0,'C','0','0','market:report:list','documentation','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:report:list' AND menu_type='C');
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '账号管理',@market_parent,3,'accounts','market/accounts/index',1,0,'C','0','0','market:account:list','peoples','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:account:list' AND menu_type='C');
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '联系申请',@market_parent,4,'contact-requests','market/contact-requests/index',1,0,'C','0','0','market:contact:list','message','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:contact:list' AND menu_type='C');
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '问题反馈',@market_parent,5,'feedback','market/feedback/index',1,0,'C','0','0','market:feedback:list','message','admin',NOW()
WHERE NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:feedback:list' AND menu_type='C');
SET @market_listing_page=(SELECT menu_id FROM sys_menu WHERE perms='market:listing:list' AND menu_type='C' LIMIT 1);
SET @market_report_page=(SELECT menu_id FROM sys_menu WHERE perms='market:report:list' LIMIT 1);
SET @market_account_page=(SELECT menu_id FROM sys_menu WHERE perms='market:account:list' LIMIT 1);
SET @market_contact_page=(SELECT menu_id FROM sys_menu WHERE perms='market:contact:list' LIMIT 1);
SET @market_feedback_page=(SELECT menu_id FROM sys_menu WHERE perms='market:feedback:list' LIMIT 1);
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT p.title,p.parent_id,1,'#',1,0,'F','0','0',p.perm,'#','admin',NOW() FROM (
 SELECT '供需审核' title,@market_listing_page parent_id,'market:listing:review' perm UNION ALL
 SELECT '举报处理',@market_report_page,'market:report:review' UNION ALL
 SELECT '企业认证',@market_account_page,'market:account:verify'
 UNION ALL SELECT '联系申请审核',@market_contact_page,'market:contact:review'
 UNION ALL SELECT '反馈处理',@market_feedback_page,'market:feedback:review'
) p WHERE NOT EXISTS(SELECT 1 FROM sys_menu m WHERE m.perms=p.perm);
UPDATE sys_menu SET parent_id=@market_listing_page WHERE perms='market:listing:review';
UPDATE sys_menu SET parent_id=@market_report_page WHERE perms='market:report:review';
UPDATE sys_menu SET parent_id=@market_account_page WHERE perms='market:account:verify';
UPDATE sys_menu SET parent_id=@market_contact_page WHERE perms='market:contact:review';
UPDATE sys_menu SET parent_id=@market_feedback_page WHERE perms='market:feedback:review';
INSERT INTO sys_role_menu(role_id,menu_id)
SELECT 1,m.menu_id FROM sys_menu m
WHERE m.perms IN ('market:contact:list','market:contact:review','market:feedback:list','market:feedback:review')
AND NOT EXISTS(SELECT 1 FROM sys_role_menu rm WHERE rm.role_id=1 AND rm.menu_id=m.menu_id);

-- 供需类型字典：用户端、后台管理、门户共用，字典键值即库存字段 kind
DELETE FROM `sys_dict_data` WHERE `dict_type` = 'market_listing_kind';
DELETE FROM `sys_dict_type` WHERE `dict_type` = 'market_listing_kind';

SET @dict_id := (SELECT IFNULL(MAX(`dict_id`), 0) + 1 FROM `sys_dict_type`);
INSERT INTO `sys_dict_type`
(`dict_id`, `dict_name`, `dict_type`, `status`, `create_by`, `create_time`, `update_by`, `update_time`, `remark`)
VALUES
(@dict_id, '海运供需类型', 'market_listing_kind', '0', 'admin', NOW(), '', NULL, '海运供需信息类型，用户端/后台/门户共用');

SET @dict_code := (SELECT IFNULL(MAX(`dict_code`), 0) FROM `sys_dict_data`);
INSERT INTO `sys_dict_data`
(`dict_code`, `dict_sort`, `dict_label`, `dict_value`, `dict_type`, `css_class`, `list_class`, `is_default`, `status`, `create_by`, `create_time`, `update_by`, `update_time`, `remark`)
VALUES
(@dict_code := @dict_code + 1, 1, '供给', 'supply', 'market_listing_kind', '', 'blue', 'Y', '0', 'admin', NOW(), '', NULL, '供给方（舱位）'),
(@dict_code := @dict_code + 1, 2, '需求', 'demand', 'market_listing_kind', '', 'orange', 'N', '0', 'admin', NOW(), '', NULL, '需求方（货源）');

-- 用户端个人资料电话区号字典，默认选中中国大陆 +86。
DELETE FROM `sys_dict_data` WHERE `dict_type` = 'market_phone_dial_code';
DELETE FROM `sys_dict_type` WHERE `dict_type` = 'market_phone_dial_code';

SET @phone_dict_id := (SELECT IFNULL(MAX(`dict_id`), 0) + 1 FROM `sys_dict_type`);
INSERT INTO `sys_dict_type`
(`dict_id`, `dict_name`, `dict_type`, `status`, `create_by`, `create_time`, `update_by`, `update_time`, `remark`)
VALUES
(@phone_dict_id, '电话区号', 'market_phone_dial_code', '0', 'admin', NOW(), '', NULL, '用户端联系人电话国际区号');

SET @phone_dict_code := (SELECT IFNULL(MAX(`dict_code`), 0) FROM `sys_dict_data`);
INSERT INTO `sys_dict_data`
(`dict_code`, `dict_sort`, `dict_label`, `dict_value`, `dict_type`, `css_class`, `list_class`, `is_default`, `status`, `create_by`, `create_time`, `update_by`, `update_time`, `remark`)
VALUES
(@phone_dict_code := @phone_dict_code + 1, 1, '+86', '86', 'market_phone_dial_code', '', 'blue', 'Y', '0', 'admin', NOW(), '', NULL, '中国大陆'),
(@phone_dict_code := @phone_dict_code + 1, 2, '+852', '852', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '中国香港'),
(@phone_dict_code := @phone_dict_code + 1, 3, '+853', '853', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '中国澳门'),
(@phone_dict_code := @phone_dict_code + 1, 4, '+886', '886', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '中国台湾'),
(@phone_dict_code := @phone_dict_code + 1, 5, '+1', '1', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '美国/加拿大'),
(@phone_dict_code := @phone_dict_code + 1, 6, '+44', '44', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '英国'),
(@phone_dict_code := @phone_dict_code + 1, 7, '+65', '65', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '新加坡'),
(@phone_dict_code := @phone_dict_code + 1, 8, '+61', '61', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '澳大利亚'),
(@phone_dict_code := @phone_dict_code + 1, 9, '+971', '971', 'market_phone_dial_code', '', 'blue', 'N', '0', 'admin', NOW(), '', NULL, '阿联酋');
