<<<<<<< HEAD
# 钉钉任务管理系统

一个基于 **HTML/CSS/JavaScript + Spring Boot** 的钉钉H5微应用，用于信息科任务管理。

## 🎯 项目特色

### ⚡ 技术架构
- **前端**: 原生HTML + CSS + JavaScript
- **后端**: Spring Boot + JPA + MySQL
- **数据库**: MySQL (47.108.39.217)
- **集成**: 钉钉JSAPI深度集成
- **特点**: 无框架依赖，轻量高效

### 🚀 核心功能
- ✅ **动态任务管理**: 创建、更新、删除任务
- ✅ **可视化甘特图**: 交互式任务时间线
- ✅ **实时状态跟踪**: 未开始、进行中、已完成、未正常进行
- ✅ **智能进度管理**: 任务进度百分比跟踪
- ✅ **历史数据查询**: 按日期范围查询历史任务
- ✅ **多用户协作**: 支持团队任务分配
- ✅ **钉钉深度集成**: 原生钉钉H5体验

### 🎨 界面特色
- 📱 **响应式设计**: 完美适配手机、平板、桌面
- 🎨 **现代化UI**: 参考Google Material Design
- 🔄 **动态交互**: 原生JavaScript实现流畅交互
- 📊 **数据可视化**: 甘特图、进度条等图表展示

## 🏗️ 技术架构

### 前端技术栈
- **HTML5** - 页面结构
- **CSS3** - 样式设计（参考Material Design）
- **JavaScript ES6+** - 交互逻辑
- **Fetch API** - HTTP请求
- **钉钉JSAPI** - 钉钉集成
- **原生开发** - 无框架依赖

### 后端技术栈
- **Java 21** + **Spring Boot 3.2.0**
- **Spring Data JPA** - 数据访问层
- **MySQL 8.0** - 数据库
- **Maven** - 项目管理
- **Swagger/OpenAPI** - API文档

### 数据库配置
- **服务器**: 47.108.39.217:3306
- **数据库**: ding_database
- **用户名**: ding_database
- **密码**: 12345678

## 快速开始

### 环境要求
- Java 17+
- MySQL 8.0+
- Maven 3.6+

### 1. 数据库初始化
```sql
-- 创建数据库
CREATE DATABASE ding_database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户
CREATE USER 'ding_database'@'%' IDENTIFIED BY '12345678';
GRANT ALL PRIVILEGES ON ding_database.* TO 'ding_database'@'%';
FLUSH PRIVILEGES;

-- 执行初始化脚本
mysql -u ding_database -p ding_database < database/init.sql
```

### 2. 配置数据库连接
编辑 `backend/src/main/resources/application.yml`：
```yaml
spring:
  datasource:
    url: jdbc:mysql://your-host:3306/ding_database?useUnicode=true&characterEncoding=utf8&useSSL=false&serverTimezone=Asia/Shanghai
    username: ding_database
    password: 12345678
```

### 3. 启动后端服务
```bash
cd backend
mvn clean install
mvn spring-boot:run
```

### 4. 部署前端到后端
```bash
# 复制前端文件到后端静态资源目录
cp -r frontend/* backend/src/main/resources/static/

# 或者使用提供的脚本
./deploy-frontend.sh  # Linux/Mac
deploy-frontend.bat   # Windows
```

### 5. 访问应用
- **前端界面**: http://localhost:8080/api/
- **API文档**: http://localhost:8080/api/swagger-ui.html
- **后端API**: http://localhost:8080/api/

### 6. 开发模式（可选）
```bash
# 前端独立开发时，可以使用任何HTTP服务器
cd frontend
python -m http.server 3000  # Python
# 或
npx serve .  # Node.js
# 访问: http://localhost:3000
```

## 项目结构

```
dingtalk-task-management/
├── database/                 # 数据库脚本
│   └── init.sql             # 初始化脚本
├── frontend/                # 前端项目（HTML/CSS/JS）
│   ├── index.html           # 主页面
│   ├── css/                 # 样式文件
│   │   └── styles.css       # 主样式文件
│   └── js/                  # JavaScript文件
│       ├── config.js        # 配置文件
│       ├── api.js           # API调用模块
│       ├── utils.js         # 工具函数
│       ├── gantt.js         # 甘特图组件
│       └── app.js           # 主应用逻辑
├── backend/                 # Spring Boot后端
│   ├── src/main/java/       # Java源码
│   │   └── com/dingtalk/taskmanagement/
│   │       ├── entity/      # 实体类
│   │       ├── repository/  # 数据访问层
│   │       ├── service/     # 业务逻辑层
│   │       ├── controller/  # 控制器层
│   │       ├── dto/         # 数据传输对象
│   │       └── config/      # 配置类
│   ├── src/main/resources/  # 资源文件
│   │   ├── static/          # 静态资源目录
│   │   └── application.yml  # 配置文件
│   └── pom.xml             # Maven配置
└── README.md               # 项目说明
```

## API接口

### 任务管理
- `GET /api/tasks/current-week` - 获取当前周任务
- `GET /api/tasks/week?weekStart=2025-06-02` - 获取指定周任务
- `GET /api/tasks/history?startDate=2025-05-01&endDate=2025-05-31` - 获取历史任务
- `POST /api/tasks` - 创建任务
- `PUT /api/tasks/{id}` - 更新任务
- `DELETE /api/tasks/{id}` - 删除任务

### 用户管理
- `GET /api/users` - 获取所有用户
- `GET /api/users/{id}` - 获取用户详情
- `POST /api/users/dingtalk` - 创建或获取钉钉用户

## 使用说明

### 1. 任务创建
1. 点击"新建本周任务"按钮
2. 填写任务标题、内容、负责人等信息
3. 设置开始日期和计划完成日期
4. 点击"本周提交"保存任务

### 2. 任务更新
1. 在甘特图中点击任务条，或在列表中点击"详情/更新"
2. 修改任务状态、进度等信息
3. 如果状态为"未正常进行"，需填写原因
4. 点击"保存更新"

### 3. 甘特图操作
- **时间导航**: 使用"上一周/下一周"按钮切换时间范围
- **任务筛选**: 选择显示选项过滤任务
- **任务详情**: 点击甘特图中的任务条查看详情

### 4. 历史查询
1. 进入"历史任务记录"页面
2. 选择日期范围或使用快速选择按钮
3. 点击"查询"按钮查看结果

## 钉钉集成

### 配置钉钉应用
1. 在钉钉开放平台创建H5微应用
2. 配置应用信息和权限
3. 更新 `js/config.js` 中的钉钉配置：
```javascript
const DINGTALK_CONFIG = {
    CORP_ID: 'your_corp_id_here',
    AGENT_ID: 'your_agent_id_here'
};
```

### 部署到钉钉
1. 将应用部署到公网可访问的服务器
2. 在钉钉管理后台配置应用首页地址
3. 设置应用可见范围和权限

## 开发指南

### 添加新功能
1. **后端**: 在对应的层级添加代码（Entity → Repository → Service → Controller）
2. **前端**: 在 `js/app.js` 中添加相应的方法和事件处理
3. **API**: 更新 `js/api.js` 中的API调用方法

### 自定义样式
- 主要样式在 `index.html` 的 `<style>` 标签中
- 使用Tailwind CSS类进行快速样式调整
- 甘特图样式可在CSS中的 `.gantt-*` 类中修改

### 数据库扩展
1. 修改实体类添加新字段
2. 更新数据库表结构
3. 相应更新DTO和API接口

## 部署说明

### 生产环境部署
1. **数据库**: 使用生产级MySQL配置
2. **应用服务器**: 推荐使用Tomcat或内嵌Tomcat
3. **反向代理**: 使用Nginx进行反向代理和静态资源服务
4. **HTTPS**: 配置SSL证书确保安全访问

### Docker部署（可选）
```dockerfile
FROM openjdk:17-jdk-slim
COPY target/task-management-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

## 常见问题

### Q: 如何修改数据库连接？
A: 编辑 `application.yml` 文件中的数据源配置。

### Q: 甘特图显示不正常怎么办？
A: 检查浏览器控制台是否有JavaScript错误，确保所有JS文件正确加载。

### Q: 如何添加新的任务状态？
A: 需要同时修改数据库枚举、Java实体类和前端配置文件。

### Q: 钉钉集成失败怎么办？
A: 检查钉钉配置是否正确，确保应用已正确配置并发布。

## 版本历史

- **v1.0.0** (2025-01-26)
  - 初始版本发布
  - 基础任务管理功能
  - 甘特图和列表视图
  - 钉钉H5微应用支持

## 技术支持

如有问题或建议，请联系开发团队。

## 许可证

本项目采用 MIT 许可证。
=======
# Snail

#### 介绍
{**以下是 Gitee 平台说明，您可以替换此简介**
Gitee 是 OSCHINA 推出的基于 Git 的代码托管平台（同时支持 SVN）。专为开发者提供稳定、高效、安全的云端软件开发协作平台
无论是个人、团队、或是企业，都能够用 Gitee 实现代码托管、项目管理、协作开发。企业项目请看 [https://gitee.com/enterprises](https://gitee.com/enterprises)}

#### 软件架构
软件架构说明


#### 安装教程

1.  xxxx
2.  xxxx
3.  xxxx

#### 使用说明

1.  xxxx
2.  xxxx
3.  xxxx

#### 参与贡献

1.  Fork 本仓库
2.  新建 Feat_xxx 分支
3.  提交代码
4.  新建 Pull Request


#### 特技

1.  使用 Readme\_XXX.md 来支持不同的语言，例如 Readme\_en.md, Readme\_zh.md
2.  Gitee 官方博客 [blog.gitee.com](https://blog.gitee.com)
3.  你可以 [https://gitee.com/explore](https://gitee.com/explore) 这个地址来了解 Gitee 上的优秀开源项目
4.  [GVP](https://gitee.com/gvp) 全称是 Gitee 最有价值开源项目，是综合评定出的优秀开源项目
5.  Gitee 官方提供的使用手册 [https://gitee.com/help](https://gitee.com/help)
6.  Gitee 封面人物是一档用来展示 Gitee 会员风采的栏目 [https://gitee.com/gitee-stars/](https://gitee.com/gitee-stars/)
>>>>>>> ee8bc2e56e2b841bd3c3b7f3e576026025211d68
