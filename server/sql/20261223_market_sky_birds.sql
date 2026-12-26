CREATE TABLE IF NOT EXISTS market_sky_bird (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 account_id BIGINT NOT NULL,
 name VARCHAR(32) NOT NULL,
 image_path VARCHAR(255) NOT NULL,
 likes INT NOT NULL DEFAULT 0,
 status VARCHAR(16) NOT NULL DEFAULT 'active',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_market_sky_bird_status_created(status,created_at),
 KEY idx_market_sky_bird_owner(account_id),
 CONSTRAINT fk_market_sky_bird_account FOREIGN KEY(account_id) REFERENCES market_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS market_sky_bird_like (
 bird_id BIGINT NOT NULL,
 account_id BIGINT NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(bird_id,account_id),
 CONSTRAINT fk_market_sky_bird_like_bird FOREIGN KEY(bird_id) REFERENCES market_sky_bird(id) ON DELETE CASCADE,
 CONSTRAINT fk_market_sky_bird_like_account FOREIGN KEY(account_id) REFERENCES market_account(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO sys_menu(menu_name,parent_id,order_num,path,component,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '天空小鸟',menu_id,6,'sky-birds','market/sky-birds/index',1,0,'C','0','0','market:sky:list','peoples','admin',NOW()
FROM sys_menu WHERE path='market' AND parent_id=0 AND NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:sky:list');
SET @market_sky_page=(SELECT menu_id FROM sys_menu WHERE perms='market:sky:list' AND menu_type='C' LIMIT 1);
INSERT INTO sys_menu(menu_name,parent_id,order_num,path,is_frame,is_cache,menu_type,visible,status,perms,icon,create_by,create_time)
SELECT '小鸟审核',@market_sky_page,1,'#',1,0,'F','0','0','market:sky:review','#','admin',NOW()
WHERE @market_sky_page IS NOT NULL AND NOT EXISTS(SELECT 1 FROM sys_menu WHERE perms='market:sky:review');
UPDATE sys_menu SET parent_id=@market_sky_page WHERE perms='market:sky:review';
INSERT INTO sys_role_menu(role_id,menu_id)
SELECT 1,menu_id FROM sys_menu WHERE perms IN ('market:sky:list','market:sky:review')
AND NOT EXISTS(SELECT 1 FROM sys_role_menu rm WHERE rm.role_id=1 AND rm.menu_id=sys_menu.menu_id);
