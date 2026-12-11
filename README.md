# Cerotd Admin

独立 Nuxt 后台，界面固定中文；MySQL 保存产品、新闻的英文、中文、俄文、西班牙文内容及询盘，图片上传到腾讯云 COS。生产环境使用 Docker，容器监听 8080 端口。

1. 新库在 MySQL 8.0.13+ 执行 `database-schema.sql`，其中包含四种语言的字段和固定产品分类翻译。
2. 复制 `.env.example` 为 `.env`，填写数据库、后台令牌、COS 和门户来源域名。`NUXT_PORTAL_ORIGIN` 与 `NUXT_PUBLIC_PORTAL_ORIGIN` 应设置为 `https://www.cerotd.com`。
3. 安装依赖后运行 `npm run dev`，访问 `/`。

产品与分类数据已导入 MySQL，产品图片存于腾讯云 COS 的 `cerotd/` 目录。页面文案跟随门户代码维护。四种语言的动态内容独立维护，不回退到英文；初始化脚本包含固定产品分类翻译，产品、新闻及新闻分类的俄文、西班牙文内容需在后台录入。

Web 在 `shared/product-categories.ts` 中固定产品分类；后台从 MySQL 读取分类供查看和产品选择，不提供分类新增、编辑或删除。两端分类 slug 应保持一致；调整分类时需同步修改 Web 配置和数据库。

内容更新后，在后台导航点“刷新数据缓存”：刷新产品列表、新闻列表、新闻分类、`/sitemap.xml` 以及公开列表接口 `/api/products`、`/api/news` 和 `/api/news-categories`，并预热 `/products`、`/news`、`/zh/products`、`/zh/news`、`/ru/products`、`/ru/news`、`/es/products`、`/es/news` 及这些列表接口。不处理分类筛选页和详情页。Web 发版后，点“刷新全站资源缓存”：清除整个门户域名的 CDN 缓存，刷新完成后读取新版首页，预热首页 HTML 及其中引用的同域 CSS、JS、图片、预取资源和网站图标，并继续预热 `/`、`/zh`、`/ru`、`/es`、各语言产品和新闻列表页，以及 `/api/products`、`/api/news` 和 `/api/news-categories`。每批最多预热 3 个 URL，等待腾讯云返回这一批每条 URL 的最终状态后才提交下一批；后台会显示成功和失败数量。不会主动预热视频文件或其他页面独有的资源。

CDN 同步复用 `NUXT_COS_SECRET_ID` 和 `NUXT_COS_SECRET_KEY`，对应腾讯云密钥需具有 CDN URL 刷新、目录刷新、刷新任务查询、URL 预热和预热任务查询权限。同步接口最多等待刷新任务 150 秒；预热队列最长等待 50 分钟。Nginx 到 admin 的 `proxy_read_timeout` 应设置为 1 小时，避免请求提前返回 504。
