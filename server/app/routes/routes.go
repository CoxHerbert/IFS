package routes

import (
	"baize/app/common/middlewares"
	"baize/app/constant/constants"
	"baize/app/ledger"
	"baize/app/market"
	"baize/app/routes/cmsRoutes"
	"baize/app/routes/customerRoutes"
	"baize/app/routes/freightRoutes"
	"baize/app/routes/genTableRoutes"
	"baize/app/routes/monitorRoutes"
	"baize/app/routes/portalRoutes"
	"baize/app/routes/quartzRoutes"
	"baize/app/routes/simpleRoutes"
	"baize/app/routes/swaggerTest"
	"baize/app/routes/systemRouter"
	"baize/app/setting"
	"baize/app/utils/logger"
	"net/http"

	_ "baize/docs"
	swaggerFiles "github.com/swaggo/files"
	gs "github.com/swaggo/gin-swagger"

	"github.com/gin-gonic/gin"
)

func Init() *gin.Engine {

	if setting.Conf.Mode == gin.ReleaseMode {
		gin.SetMode(gin.ReleaseMode) // gin设置成发布模式
	}
	r := gin.New()
	r.Use(logger.GinLogger(), logger.GinRecovery(true))
	r.Use(Cors())
	group := r.Group("")
	group.GET("/swagger/*any", gs.WrapHandler(swaggerFiles.Handler))
	group.Static(constants.ResourcePrefix, setting.Conf.Profile)
	//不做鉴权的
	{
		systemRouter.InitLoginRouter(group)   //获取登录信息
		swaggerTest.InitGenTableRouter(group) //swaggerTest演示
		portalRoutes.InitContactRouter(group) //官网联系我们提交
		portalRoutes.InitArticleRouter(group)
		customerRoutes.InitPortalCustomerRouter(group)
		ledger.RegisterRoutes(group)
		market.RegisterRoutes(group)
		freightRoutes.InitPortalShipmentRouter(group)
	}
	//做鉴权的
	group.Use(middlewares.JWTAuthMiddleware())
	{

		systemRouter.InitGetUser(group)           //获取登录信息
		systemRouter.InitSysProfileRouter(group)  //个人信息
		systemRouter.InitSysUserRouter(group)     //用户相关
		systemRouter.InitSysDeptRouter(group)     //部门相关
		systemRouter.InitSysDictDataRouter(group) //数据字典信息
		systemRouter.InitSysRoleRouter(group)     //角色相关
		systemRouter.InitSysMenuRouter(group)     //菜单相关
		systemRouter.InitSysConfigRouter(group)   //参数配置
		systemRouter.InitSysDictTypeRouter(group) //数据字典属性
		systemRouter.InitSysPostRouter(group)     //岗位属性
		systemRouter.InitSysNotificationRouter(group)
		monitorRoutes.InitSysUserOnlineRouter(group) //在线用户监控
		monitorRoutes.InitSysLogininforRouter(group) //登录用户日志
		monitorRoutes.InitSysOperLogRouter(group)    //操作日志
		monitorRoutes.InitServerRouter(group)        //服务监控
		genTableRoutes.InitGenTableRouter(group)     //代码生成
		quartzRoutes.InitJobRouter(group)            //定时任务
		portalRoutes.InitContactManageRouter(group)  //官网线索管理
		cmsRoutes.InitArticleManageRouter(group)
		customerRoutes.InitCustomerManageRouter(group)
		simpleRoutes.InitSimpleRouter(group)
		freightRoutes.InitShipmentManageRouter(group)
		freightRoutes.InitReceiptManageRouter(group)
		freightRoutes.InitPaymentDeclarationManageRouter(group)

	}

	r.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"msg": "404",
		})
	})

	return r

}

// 处理跨域请求,支持options访问// Handle browser CORS requests, including Authorization preflights.
func Cors() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.GetHeader("Origin") != "" {
			c.Header("Access-Control-Allow-Origin", "*")
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin, X-Requested-With, Cache-Control, Pragma")
			c.Header("Access-Control-Expose-Headers", "Content-Length, Content-Type")
			c.Header("Access-Control-Max-Age", "600")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
