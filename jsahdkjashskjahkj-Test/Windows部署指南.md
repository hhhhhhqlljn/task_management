# 🖥️ Windows服务器部署指南

## 📋 环境要求

### **系统要求**
- **操作系统**: Windows Server 2016/2019/2022 或 Windows 10/11
- **内存**: 最少 4GB，推荐 8GB+
- **存储**: 最少 50GB 可用空间
- **网络**: 公网IP，开放 3000、8080 端口

### **软件环境**
- **Java**: JDK 11 或 17 (推荐 OpenJDK)
- **Maven**: 3.6+ (用于构建后端)
- **Node.js**: 16+ (用于前端)
- **数据库**: MySQL 8.0+

## 🔧 环境安装步骤

### **1. 安装Java JDK**
```cmd
# 下载并安装OpenJDK 11
# 下载地址: https://adoptium.net/
# 安装后配置环境变量 JAVA_HOME

# 验证安装
java -version
```

### **2. 安装Maven**
```cmd
# 下载Maven: https://maven.apache.org/download.cgi
# 解压到 C:\Program Files\Apache\maven
# 配置环境变量 MAVEN_HOME 和 PATH

# 验证安装
mvn -version
```

### **3. 安装Node.js**
```cmd
# 下载Node.js: https://nodejs.org/
# 安装LTS版本

# 验证安装
node -v
npm -v
```

### **4. 安装MySQL**
```cmd
# 下载MySQL Installer: https://dev.mysql.com/downloads/installer/
# 安装MySQL Server 8.0

# 启动MySQL服务
net start mysql
```

## 📦 项目部署步骤

### **第一步：准备项目文件**
```cmd
# 将项目文件上传到服务器，例如：C:\DD\
# 项目结构：
# C:\DD\
# ├── backend\          (后端Spring Boot项目)
# ├── frontend\         (前端静态文件)
# └── database\         (数据库脚本)
```

### **第二步：数据库配置**
```sql
-- 连接MySQL
mysql -u root -p

-- 创建数据库
CREATE DATABASE ding_database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户
CREATE USER 'ding_database'@'%' IDENTIFIED BY '12345678';
GRANT ALL PRIVILEGES ON ding_database.* TO 'ding_database'@'%';
FLUSH PRIVILEGES;

-- 导入初始化脚本（如果有）
USE ding_database;
-- SOURCE C:/DD/database/init.sql;
```

### **第三步：后端部署**
```cmd
# 进入后端目录
cd C:\DD\backend

# 编译项目
mvn clean package -DskipTests

# 启动后端服务
mvn spring-boot:run

# 或者使用编译好的jar文件启动
# java -jar target\*.jar
```

**验证后端启动：**
```cmd
# 检查8080端口是否监听
netstat -ano | findstr :8080

# 检查Java进程
tasklist | findstr java

# 测试API健康检查
# 浏览器访问: http://localhost:8080/api/actuator/health
```

### **第四步：前端部署**
```cmd
# 进入前端目录
cd C:\DD\frontend

# 安装依赖（如果需要）
# npm install

# 启动前端服务（开发模式）
# 使用Python的简单HTTP服务器
python -m http.server 3000

# 或者使用Node.js的http-server
# npm install -g http-server
# http-server -p 3000
```

**验证前端启动：**
```cmd
# 检查3000端口是否监听
netstat -ano | findstr :3000

# 浏览器访问: http://localhost:3000
```

### **第五步：修改前端API配置**
```cmd
# 编辑前端配置文件
# 文件路径: C:\DD\frontend\js\config.js
```

**修改API地址：**
```javascript
// 将localhost改为服务器公网IP
const API_CONFIG = {
    // 后端API基础URL
    BASE_URL: 'http://YOUR_SERVER_IP:8080/api',
    // 例如: BASE_URL: 'http://114.215.194.214:8080/api',

    // 其他配置保持不变...
};
```

### **第六步：配置防火墙和安全组**

**Windows防火墙配置：**
```cmd
# 开放前端端口3000
netsh advfirewall firewall add rule name="Frontend 3000" dir=in action=allow protocol=TCP localport=3000

# 开放后端端口8080
netsh advfirewall firewall add rule name="Backend API 8080" dir=in action=allow protocol=TCP localport=8080

# 查看防火墙规则
netsh advfirewall firewall show rule name="Frontend 3000"
netsh advfirewall firewall show rule name="Backend API 8080"
```

**云服务器安全组配置：**
在云服务器控制台添加安全组规则：
- **端口3000**: TCP协议，授权对象 0.0.0.0/0 (前端HTTP服务)
- **端口8080**: TCP协议，授权对象 0.0.0.0/0 (后端API服务)

### **第七步：修改后端CORS配置**

**编辑后端配置文件：**
```cmd
# 文件路径: C:\DD\backend\src\main\resources\application.yml
```

**修改CORS配置允许公网访问：**
```yaml
app:
  cors:
    # 添加服务器公网IP到允许的源
    allowed-origins: "http://localhost:3000,http://127.0.0.1:3000,http://YOUR_SERVER_IP:3000"
    # 例如: allowed-origins: "http://localhost:3000,http://127.0.0.1:3000,http://114.215.194.214:3000"
    allowed-methods: GET,POST,PUT,DELETE,OPTIONS
    allowed-headers: "*"
    allow-credentials: true
```

**重启后端服务：**
```cmd
# 停止当前后端进程
# 找到Java进程PID
tasklist | findstr java

# 结束进程（替换PID为实际值）
taskkill /PID <PID> /F

# 重新启动后端
cd C:\DD\backend
mvn spring-boot:run
```

## � 启动和访问

### **启动顺序**
1. **启动MySQL数据库**
2. **启动后端服务** (端口8080)
3. **启动前端服务** (端口3000)

### **访问地址**
- **前端应用**: `http://YOUR_SERVER_IP:3000`
- **后端API**: `http://YOUR_SERVER_IP:8080/api`
- **API健康检查**: `http://YOUR_SERVER_IP:8080/api/actuator/health`

## �🔍 故障排查

### **常见问题解决**

#### **1. 后端无法启动**
```cmd
# 检查Java版本
java -version

# 检查Maven版本
mvn -version

# 查看后端日志
cd C:\DD\backend
type logs\task-management.log

# 检查数据库连接
mysql -u ding_database -p ding_database
```

#### **2. 前端无法访问后端**
```cmd
# 检查后端是否运行
netstat -ano | findstr :8080

# 检查防火墙规则
netsh advfirewall firewall show rule name="Backend API 8080"

# 测试API连接
# 浏览器访问: http://YOUR_SERVER_IP:8080/api/actuator/health
```

#### **3. 端口占用问题**
```cmd
# 检查端口占用
netstat -ano | findstr :3000
netstat -ano | findstr :8080

# 结束占用进程
taskkill /PID <进程ID> /F
```

## 📊 监控和维护

### **服务监控**
```cmd
# 查看Java进程
tasklist | findstr java

# 查看端口监听状态
netstat -ano | findstr :3000
netstat -ano | findstr :8080

# 查看后端日志
cd C:\DD\backend
type logs\task-management.log

# 实时监控日志
powershell Get-Content "C:\DD\backend\logs\task-management.log" -Wait
```

### **定期维护**
- 定期清理日志文件
- 监控磁盘空间使用
- 定期备份数据库
- 更新Java和MySQL版本

## 🎯 部署完成检查清单

- ✅ MySQL数据库运行正常
- ✅ 后端服务运行在8080端口
- ✅ 前端服务运行在3000端口
- ✅ 防火墙开放3000和8080端口
- ✅ 云服务器安全组配置正确
- ✅ 前端API配置指向正确地址
- ✅ 后端CORS配置允许公网访问
- ✅ API健康检查返回正常

---

**Windows部署指南完成！按照步骤操作即可成功部署！** 🚀
npx http-server -p 3000