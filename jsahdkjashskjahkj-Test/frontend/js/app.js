/**
 * 主应用逻辑
 * 管理页面路由、状态和用户交互
 */

class TaskManagementApp {
    constructor() {
        this.currentPage = 'pageCurrentWeek';
        this.currentView = 'gantt';
        this.currentUser = null;
        this.ganttManager = null;
        this.tasks = [];
        this.init();
    }

    /**
     * 初始化应用
     */
    async init() {
        console.log('初始化任务管理系统...');

        try {
            // 初始化钉钉环境
            await this.initDingTalk();

            // 初始化UI
            this.initUI();

            // 初始化甘特图
            this.initGantt();

            // 检查数据库连接并加载初始数据
            await this.checkDatabaseConnection();
            await this.loadInitialData();

            console.log('系统初始化完成');
            showNotification('系统初始化成功，已连接到数据库', 'success');
        } catch (error) {
            console.error('系统初始化失败:', error);
            showNotification('系统初始化失败: ' + error.message, 'error');
        }
    }

    /**
     * 检查数据库连接
     */
    async checkDatabaseConnection() {
        try {
            console.log('🔄 检查数据库连接...');
            showLoading('连接数据库中...');

            // 尝试获取用户列表来测试数据库连接
            const response = await API.user.getAllActiveUsers();

            if (response.success) {
                const users = response.data?.data || response.data || [];
                console.log('✅ 数据库连接成功，用户数量:', users.length);

                // 如果没有用户数据，提示需要初始化
                if (users.length === 0) {
                    console.log('⚠️ 数据库中没有用户数据，可能需要执行初始化脚本');
                    showNotification('数据库连接成功，但没有用户数据。请确保已执行 database/init.sql 脚本', 'warning');
                }
            } else {
                throw new Error('数据库连接失败: ' + (response.message || '未知错误'));
            }
        } catch (error) {
            console.error('❌ 数据库连接检查失败:', error);
            showNotification('无法连接到数据库，请检查后端服务是否启动', 'error');
            throw new Error('无法连接到数据库，请检查网络和数据库配置');
        } finally {
            hideLoading();
        }
    }

    /**
     * 初始化钉钉环境
     */
   async initDingTalk() {
       try {
           // 检查是否在钉钉环境中
           const isDingTalk = navigator.userAgent.toLowerCase().includes('dingtalk');

           if (isDingTalk && typeof dd !== 'undefined') {
               // 钉钉环境初始化
               await new Promise((resolve, reject) => {
                   dd.ready(() => {
                       console.log('钉钉环境初始化成功');
                       resolve();
                   });
                   dd.error(reject);
               });

               // 获取用户信息
               this.currentUser = await this.getDingTalkUserInfo();
           } else {
               // 非钉钉环境，尝试从数据库获取用户
               console.log('非钉钉环境，尝试从数据库获取用户...');
               try {
                   this.currentUser = await this.getUserFromDatabase();
               } catch (dbError) {
                   console.warn('从数据库获取用户失败，回退到测试模式:', dbError);
                   // 获取失败，使用默认测试用户
                   this.currentUser = {
                       id: 1,
                       name: '测试用户',
                       dingtalkUserId: 'test_user_001',
                       department: '信息科',
                       avatar: 'https://static.dingtalk.com/media/lADPDgQ9rQzN1QzNA7TNA7Q_750_750.jpg'
                   };
               }
           }

           // 设置API客户端的当前用户
           API.client.setCurrentUser(this.currentUser);

           // 更新UI显示
           this.updateUserInfo();

       } catch (error) {
           console.warn('钉钉初始化失败，使用测试模式:', error);
           // 使用默认测试用户
           this.currentUser = {
               id: 1,
               name: '测试用户',
               dingtalkUserId: 'test_user_001',
               department: '信息科',
               avatar: 'https://static.dingtalk.com/media/lADPDgQ9rQzN1QzNA7TNA7Q_750_750.jpg'
           };
           API.client.setCurrentUser(this.currentUser);
           this.updateUserInfo();
       }
   }
   
   /**
    * 从数据库获取用户信息
    */
   async getUserFromDatabase() {
       try {
           console.log('从数据库获取用户信息...');
           
           // 先检查localStorage中是否有保存的用户ID
           const savedUserId = localStorage.getItem('currentUserId');
           
           // 获取所有激活的用户
           const response = await API.user.getAllActiveUsers();
           
           if (response.success && response.data && response.data.length > 0) {
               const users = response.data;
               console.log('从数据库获取到用户列表，共', users.length, '个用户');
               
               // 如果有保存的用户ID，优先使用该用户
               if (savedUserId) {
                   const savedUser = users.find(user => user.id.toString() === savedUserId);
                   if (savedUser) {
                       console.log('使用保存的用户ID:', savedUserId, '用户:', savedUser.name);
                       return savedUser;
                   }
               }
               
               // 默认返回第一个用户
               const firstUser = users[0];
               console.log('使用数据库中的第一个用户:', firstUser.name);
               return firstUser;
           } else {
               throw new Error('数据库中没有用户数据');
           }
       } catch (error) {
           console.error('从数据库获取用户信息失败:', error);
           throw error;
       }
   }

   /**
    * 获取钉钉用户信息
    */
   async getDingTalkUserInfo() {
       return new Promise((resolve, reject) => {
           dd.runtime.permission.requestAuthCode({
               corpId: CONFIG.DINGTALK.CORP_ID,
               onSuccess: async (result) => {
                   try {
                       // 1. 获取用户基本信息
                       const userInfo = await this.getDingTalkUserBaseInfo(result.code);

                       // 2. 获取用户详情(包括部门、职位等)
                       const userDetail = await this.getDingTalkUserDetail(userInfo.userid);

                       // 3. 合并用户信息
                       const fullUserInfo = {
                           ...userInfo,
                           ...userDetail,
                           authCode: result.code
                       };

                       // 4. 同步到后端
                       const response = await API.user.getOrCreateUser(fullUserInfo);

                       if (response.success) {
                           const userData = response.data;
                           console.log('钉钉用户同步成功:', userData);

                           // 更新用户头像显示
                           this.updateUserAvatar(userData.avatarUrl);

                           resolve(userData);
                       } else {
                           throw new Error(response.message || '用户同步失败');
                       }
                   } catch (error) {
                       console.error('钉钉用户信息获取失败:', error);
                       reject(error);
                   }
               },
               onFail: reject
           });
       });
   }

   /**
    * 获取钉钉用户基本信息
    */
   async getDingTalkUserBaseInfo(authCode) {
       return new Promise((resolve, reject) => {
           dd.runtime.permission.requestAuthCode({
               corpId: CONFIG.DINGTALK.CORP_ID,
               onSuccess: (result) => {
                   resolve({
                       authCode: result.code,
                       corpId: CONFIG.DINGTALK.CORP_ID
                   });
               },
               onFail: reject
           });
       });
   }

   /**
    * 获取钉钉用户详情
    */
   async getDingTalkUserDetail(userId) {
       return new Promise((resolve, reject) => {
           dd.biz.user.get({
               userId: userId,
               onSuccess: (result) => {
                   resolve({
                       name: result.name,
                       avatarUrl: result.avatar,
                       department: result.departments && result.departments.length > 0 ? result.departments[0].name : '未知部门',
                       position: result.position,
                       mobile: result.mobile,
                       email: result.email
                   });
               },
               onFail: reject
           });
       });
   }

   /**
    * 更新用户头像显示
    */
   updateUserAvatar(avatarUrl) {
       const userAvatar = Utils.DOM.getElementById('userAvatar');
       if (userAvatar) {
           userAvatar.src = avatarUrl || 'https://static.dingtalk.com/media/lADPDgQ9rQzN1QzNA7TNA7Q_750_750.jpg';
           userAvatar.style.display = 'block';
       } else {
           // 如果元素不存在，创建并添加到DOM
           const userInfo = Utils.DOM.getElementById('userInfo');
           if (userInfo) {
               const avatar = document.createElement('img');
               avatar.id = 'userAvatar';
               avatar.className = 'user-avatar';
               avatar.src = avatarUrl || 'https://static.dingtalk.com/media/lADPDgQ9rQzN1QzNA7TNA7Q_750_750.jpg';
               userInfo.insertBefore(avatar, userInfo.firstChild);
           }
       }
   }

    /**
     * 初始化UI
     */
    async initUI() {
        // 设置当前日期
        this.updateCurrentDate();

        // 设置当前周日期范围
        this.updateCurrentWeekRange();

        // 初始化甘特图日期选择器
        this.initGanttDatePickers();

        // 绑定事件监听器
        this.bindEventListeners();

        // 设置定时器更新日期
        setInterval(() => {
            this.updateCurrentDate();
        }, 60000); // 每分钟更新一次
        
        // 初始化未读通知计数
        if (this.currentUser) {
            // 立即调用一次更新未读计数，确保页面加载时显示
            this.updateUnreadCount();
        }
    }

    /**
     * 初始化甘特图日期选择器
     */
    initGanttDatePickers() {
        const ganttStartInput = Utils.DOM.getElementById('ganttStartDate');
        const ganttEndInput = Utils.DOM.getElementById('ganttEndDate');
        const listStartInput = Utils.DOM.getElementById('listStartDate');
        const listEndInput = Utils.DOM.getElementById('listEndDate');

        if (ganttStartInput && ganttEndInput) {
            // 设置默认日期范围：当前周的周一到周日
            const today = new Date();
            const day = today.getDay() || 7;
            const monday = new Date(today);
            monday.setDate(today.getDate() - day + 1);

            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);

            const startDateStr = Utils.Date.formatDate(monday);
            const endDateStr = Utils.Date.formatDate(sunday);

            ganttStartInput.value = startDateStr;
            ganttEndInput.value = endDateStr;

            // 同步列表日期选择器
            if (listStartInput && listEndInput) {
                listStartInput.value = startDateStr;
                listEndInput.value = endDateStr;
            }

            console.log('🎯 设置默认甘特图和列表日期范围:', {
                start: startDateStr,
                end: endDateStr
            });
        }
    }

    /**
     * 初始化列表日期选择器
     */
    initListDatePickers() {
        const startInput = Utils.DOM.getElementById('listStartDate');
        const endInput = Utils.DOM.getElementById('listEndDate');

        if (startInput && endInput) {
            // 设置默认日期范围：当前日期前15天到后30天
            const today = new Date();
            const startDate = new Date(today);
            startDate.setDate(today.getDate() - 15);

            const endDate = new Date(today);
            endDate.setDate(today.getDate() + 30);

            startInput.value = Utils.Date.formatDate(startDate);
            endInput.value = Utils.Date.formatDate(endDate);

            console.log('🎯 设置默认列表日期范围:', {
                start: startInput.value,
                end: endInput.value
            });
        }
    }

    /**
     * 初始化甘特图
     */
    initGantt() {
        console.log('🎯 初始化甘特图...');
        try {
            this.ganttManager = new GanttManager();
            this.ganttManager.init();
            console.log('✅ 甘特图初始化成功');
        } catch (error) {
            console.error('❌ 甘特图初始化失败:', error);
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEventListeners() {
        // 视图切换
        Utils.DOM.addEventListener(Utils.DOM.getElementById('tabGantt'), 'click', () => {
            this.switchView('gantt');
        });
        
        Utils.DOM.addEventListener(Utils.DOM.getElementById('tabList'), 'click', () => {
            this.switchView('list');
        });

        // 任务筛选
        const filterSelect = Utils.DOM.getElementById('taskFilter');
        if (filterSelect) {
            Utils.DOM.addEventListener(filterSelect, 'change', (e) => {
                this.filterTasks(e.target.value);
            });
        }

        // 列表视图任务筛选
        const listFilterSelect = Utils.DOM.getElementById('listFilter');
        if (listFilterSelect) {
            Utils.DOM.addEventListener(listFilterSelect, 'change', (e) => {
                this.filterTasks(e.target.value);
            });
        }

        // 表单提交
        const newTaskForm = Utils.DOM.getElementById('newTaskForm');
        if (newTaskForm) {
            Utils.DOM.addEventListener(newTaskForm, 'submit', (e) => {
                e.preventDefault();
                this.handleNewTaskSubmit(e);
            });
        }

        // 页面导航
        Utils.DOM.addEventListener(document, 'click', (e) => {
            if (e.target.matches('[onclick]')) {
                // 阻止默认的onclick处理，使用我们的路由系统
                e.preventDefault();
            }
        });
    }

    /**
     * 加载初始数据
     */
    async loadInitialData() {
        await this.loadUsers(); // 加载用户列表
        await this.loadCurrentWeekTasks();

        // 同时为甘特图加载默认日期范围的数据
        const startInput = Utils.DOM.getElementById('ganttStartDate');
        const endInput = Utils.DOM.getElementById('ganttEndDate');

        if (startInput && endInput && startInput.value && endInput.value) {
            console.log('🎯 加载甘特图默认日期范围数据...');
            await this.loadTasksInDateRange(startInput.value, endInput.value);
        }
        
        // 初始化时只加载未读通知计数，不加载完整通知列表
        if (this.currentUser) {
            console.log('📢 加载未读通知计数...');
            // 使用带参数的updateUnreadCount方法，确保它从API获取计数
            await this.updateUnreadCount(undefined);
        }
    }

    /**
     * 加载用户列表
     */
    async loadUsers() {
        try {
            console.log('🔄 开始加载用户列表...');
            const response = await API.user.getAllActiveUsers();
            console.log('📄 用户API响应:', response);

            if (response.success) {
                // 处理不同的响应数据结构
                let users = response.data;
                if (response.data && response.data.data) {
                    users = response.data.data;
                }

                this.users = users || [];
                console.log('✅ 用户数据加载成功:', this.users.length, '个用户');
                this.updateUserSelect();
            } else {
                throw new Error(response.message || '获取用户列表失败');
            }
        } catch (error) {
            console.error('❌ 加载用户列表失败:', error);
            console.log('🔄 使用默认用户列表...');

            // 使用默认用户列表
            this.users = [
                { id: 1, name: '张三' },
                { id: 2, name: '李四' },
                { id: 3, name: '王五' },
                { id: 4, name: '赵六' },
                { id: 5, name: '钱七' }
            ];
            this.updateUserSelect();
            showNotification('无法从数据库加载用户，使用默认用户列表', 'warning');
        }
    }

    /**
     * 更新用户选择下拉框
     */
    updateUserSelect() {
        const select = Utils.DOM.getElementById('taskAssignee');
        if (select && this.users) {
            select.innerHTML = '<option value="">请选择负责人</option>' +
                this.users.map(user =>
                    `<option value="${user.id}">${user.name}</option>`
                ).join('');
        }
    }

    /**
     * 加载当前周任务
     */
    async loadCurrentWeekTasks() {
        console.log('开始加载当前周任务...');
        // 只调用一次API，然后同时更新列表和甘特图
        await this.loadTaskList();
    }

    /**
     * 加载任务列表
     */
    async loadTaskList() {
        try {
            showLoading('正在从数据库加载任务数据...');
            console.log('调用API获取当前周任务...');
            const response = await API.task.getCurrentWeekTasks();
            
            if (response.success) {
                let allTasks = response.data || [];
                
                // 根据用户职位过滤任务
                if (this.currentUser && this.currentUser.position !== '主管') {
                    // 普通员工只能看到自己负责的任务
                    this.tasks = allTasks.filter(task => task.assigneeId === this.currentUser.id);
                    console.log('普通员工视图，过滤后任务数量:', this.tasks.length);
                } else {
                    // 主管可以看到所有任务
                    this.tasks = allTasks;
                    console.log('主管视图，所有任务数量:', this.tasks.length);
                }
                
                this.allTasks = [...this.tasks]; // 保存过滤后的任务副本用于筛选
                console.log('成功加载任务数据:', this.tasks.length, '个任务');
                this.renderTaskList();

                // 更新甘特图
                if (this.ganttManager && typeof this.ganttManager.setTasks === 'function') {
                    console.log('更新甘特图数据...');
                    this.ganttManager.setTasks(this.tasks);
                } else {
                    console.warn('甘特图管理器不可用');
                }

                if (this.tasks.length === 0) {
                    console.log('数据库中暂无任务数据');
                    showNotification('数据库中暂无任务数据，您可以创建新任务', 'info');
                } else {
                    console.log('任务数据加载完成');
                }
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error('加载任务列表失败:', error);
            showNotification('从数据库加载任务失败: ' + error.message, 'error');
            // 设置空任务列表以显示空状态
            this.tasks = [];
            this.renderTaskList();
        } finally {
            hideLoading();
        }
    }

    /**
     * 渲染任务列表
     */
    renderTaskList() {
        console.log('🎯 renderTaskList 被调用，任务数量:', this.tasks.length);

        // 根据当前页面选择正确的表格
        let tbody;
        if (this.currentPage === 'pageCurrentWeek') {
            tbody = Utils.DOM.getElementById('taskTableBody');
        } else if (this.currentPage === 'pageHistory') {
            tbody = Utils.DOM.getElementById('historyTaskTableBody');
        } else {
            tbody = Utils.DOM.getElementById('taskTableBody');
        }

        console.log('🎯 当前页面:', this.currentPage);
        console.log('🎯 选择的表格元素:', tbody);

        if (!tbody) {
            console.error('❌ 找不到任务表格元素');
            return;
        }


        console.log('🎯 渲染任务数据:', this.tasks.map(t => ({id: t.id, title: t.title})));

        tbody.innerHTML = this.tasks.map(task => {
            console.log('🎯 渲染任务:', task.id, task.title);
            return `
            <tr>
                <td>${Utils.String.truncate(task.title || '无标题', 30)}</td>
                <td>${task.assigneeName || '未分配'}</td>
                <td>${task.plannedCompletionDate || task.endDate || '未设置'}</td>
                <td>
                    <span class="status-tag ${task.status}">
                        ${task.statusText || CONFIG.APP.TASK_STATUS_TEXT[task.status] || task.status}
                    </span>
                </td>
                <td>
                    <div class="progress-container">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${task.progress || 0}%"></div>
                        </div>
                        <span class="progress-text">${task.progress || 0}%</span>
                    </div>
                </td>
                <td>
                    <button class="action-btn edit" onclick="editTaskWithUpdate(${task.id})">详情/更新</button>
                </td>
            </tr>
            `;
        }).join('');
    }

    /**
     * 切换视图
     */
    switchView(view) {
        // 更新标签状态
        Utils.DOM.querySelectorAll('.tab-button').forEach(btn => {
            Utils.DOM.removeClass(btn, 'active');
        });
        
        const activeTab = Utils.DOM.querySelector(`[data-view="${view}"]`);
        if (activeTab) {
            Utils.DOM.addClass(activeTab, 'active');
        }

        // 切换视图内容
        Utils.DOM.querySelectorAll('.view-content').forEach(content => {
            Utils.DOM.removeClass(content, 'active');
        });

        const activeView = Utils.DOM.getElementById(view + 'View');
        if (activeView) {
            Utils.DOM.addClass(activeView, 'active');
        }

        this.currentView = view;
    }

    /**
     * 筛选任务
     */
    filterTasks(filter) {
        // 只在筛选条件改变时才同步选项
        const ganttSelect = Utils.DOM.getElementById('taskFilter');
        const listSelect = Utils.DOM.getElementById('listFilter');

        // 确定触发筛选的来源
        let source = 'gantt'; // 默认来源为甘特图
        if (document.activeElement === listSelect) {
            source = 'list';
        }

        // 只同步另一个下拉框的值，避免循环调用
        if (source === 'gantt' && listSelect && listSelect.value !== filter) {
            listSelect.value = filter;
        } else if (source === 'list' && ganttSelect && ganttSelect.value !== filter) {
            ganttSelect.value = filter;
        }

        if (this.ganttManager) {
            this.ganttManager.setFilter(filter);
        }

        // 同时筛选列表视图的任务
        this.applyListFilter(filter);
    }

    /**
     * 应用列表筛选
     */
    applyListFilter(filter) {
        if (!this.allTasks) {
            this.allTasks = [...this.tasks];
        }

        let filteredTasks = this.allTasks;

        switch (filter) {
            case 'in-progress':
                filteredTasks = filteredTasks.filter(task => task.status === 'in-progress');
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.status === 'completed');
                break;
            case 'not-normal':
                filteredTasks = filteredTasks.filter(task => task.status !== 'not-normal');
                break;
            case 'priority-high':
                filteredTasks = filteredTasks.filter(task => task.priority === 'high');
                break;
            case 'priority-medium':
                filteredTasks = filteredTasks.filter(task => task.priority === 'medium');
                break;
            case 'priority-low':
                filteredTasks = filteredTasks.filter(task => task.priority === 'low');
                break;
            case 'priority-urgent':
                filteredTasks = filteredTasks.filter(task => task.priority === 'urgent');
                break;
            default:
                filteredTasks = this.allTasks;
        }

        this.tasks = filteredTasks;
        this.renderTaskList();
        this.updateListTaskCount(filteredTasks.length);

        // 只有在当前视图为甘特图时才更新甘特图任务
        if (this.currentView === 'gantt' && this.ganttManager) {
            this.ganttManager.setTasks(this.tasks);
        }
    }

    /**
     * 显示页面
     */
    showPage(pageId) {
        // 隐藏所有页面并清空非活动页面内容
        Utils.DOM.querySelectorAll('.page').forEach(page => {
            Utils.DOM.removeClass(page, 'active');
            // 只保留当前页面和骨架内容
            if (page.id !== pageId && !page.id.includes('skeleton')) {
                // 对于通知页面特殊处理
                if (page.id === 'pageNotifications') {
                    const container = Utils.DOM.getElementById('notificationsContainer');
                    if (container) {
                        container.innerHTML = '';
                    }
                }
            }
        });

        // 显示目标页面
        const targetPage = Utils.DOM.getElementById(pageId);
        if (targetPage) {
            Utils.DOM.addClass(targetPage, 'active');
            this.currentPage = pageId;
        }

        // 更新导航状态
        this.updateNavigation();
    }

    /**
     * 更新导航状态
     */
    updateNavigation() {
        Utils.DOM.querySelectorAll('.nav-link').forEach(link => {
            Utils.DOM.removeClass(link, 'active');
        });

        // 根据当前页面设置活动导航
        if (this.currentPage === 'pageCurrentWeek') {
            const myTasksNav = Utils.DOM.querySelector('[onclick="showCurrentWeekPage()"]');
            if (myTasksNav) {
                Utils.DOM.addClass(myTasksNav, 'active');
            }
        } else if (this.currentPage === 'pageHistory') {
            const historyNav = Utils.DOM.querySelector('[onclick="showHistoryPage()"]');
            if (historyNav) {
                Utils.DOM.addClass(historyNav, 'active');
            }
        }
    }

    /**
     * 更新当前日期显示
     */
    updateCurrentDate() {
        const dateElement = Utils.DOM.getElementById('currentDate');
        if (dateElement) {
            dateElement.textContent = Utils.Date.formatDate(new Date(), 'YYYY年MM月DD日 星期');
        }
    }

    /**
     * 更新当前周日期范围
     */
    updateCurrentWeekRange() {
        const rangeElement = Utils.DOM.getElementById('currentWeekRange');
        if (rangeElement) {
            const currentWeek = Utils.Date.getCurrentWeek();
            rangeElement.textContent = `${currentWeek.start} - ${currentWeek.end}`;
        }
    }

    /**
     * 更新用户信息显示
     */
    updateUserInfo() {
        const userNameElement = Utils.DOM.getElementById('userName');
        if (userNameElement && this.currentUser) {
            userNameElement.textContent = this.currentUser.name;
        }
    }

    /**
     * 同步钉钉组织架构
     */
    async syncDingTalkOrganization() {
        try {
            console.log('🔄 开始同步钉钉组织架构...');

            // 调用后端API同步组织架构
            const response = await fetch('/api/dingtalk/sync-organization', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Id': this.currentUser?.id
                }
            });

            const data = await response.json();
            if (data.success) {
                console.log('✅ 组织架构同步成功:', data.message);
                showNotification('组织架构同步成功', 'success');

                // 重新加载用户列表
                await this.refreshUserList();
            } else {
                throw new Error(data.message || '组织架构同步失败');
            }
        } catch (error) {
            console.error('❌ 组织架构同步失败:', error);
            showNotification('组织架构同步失败: ' + error.message, 'error');
        }
    }

    /**
     * 刷新用户列表缓存
     */
    async refreshUserList() {
        try {
            // 清除缓存并重新获取用户列表
            const response = await API.user.getAllActiveUsers();
            if (response.success) {
                console.log('✅ 用户列表刷新成功，用户数量:', response.data.length);
            }
        } catch (error) {
            console.warn('用户列表刷新失败:', error);
        }
    }

    /**
     * 显示任务详情
     */
    showTaskDetail(task) {
        // 实现任务详情显示逻辑
        console.log('显示任务详情:', task);
    }

    /**
     * 处理新建任务表单提交
     */
    async handleNewTaskSubmit(event) {
        const formData = new FormData(event.target);

        // 计算当前周的开始和结束日期
        const currentWeek = Utils.Date.getCurrentWeek();

        const taskData = {
            title: formData.get('title'),
            content: formData.get('description'), // 后端期望的是content字段
            assigneeId: parseInt(formData.get('assigneeId')),
            priority: formData.get('priority'),
            startDate: formData.get('startDate'),
            plannedCompletionDate: formData.get('endDate'), // 后端期望的字段名
            weekStartDate: currentWeek.start, // 添加周开始日期
            weekEndDate: currentWeek.end, // 添加周结束日期
            status: 'not-started',
            progress: 0
        };

        try {
            showLoading('正在保存任务到数据库...');
            console.log('发送任务创建请求:', taskData);
            const response = await API.task.createTask(taskData);

            if (response.success) {
                console.log('任务创建成功:', response.data);
                showNotification('任务已成功保存到数据库！', 'success');
                event.target.reset(); // 重置表单
                this.showPage('pageCurrentWeek'); // 返回主页
                await this.searchListTasks(); // 刷新任务列表
                
                // 发送任务创建通知
                try {
                    const task = response.data;
                    // 发送钉钉通知
                    const notificationContent = `任务 "${task.title}" 已创建并分配给您。`;
                    await API.notification.sendDingTalkNotification(task.assigneeId, notificationContent);
                    // 创建系统内通知
                    await API.notification.createSystemNotification(
                        task.assigneeId, 
                        notificationContent, 
                        'task', 
                        task.id
                    );
                    console.log('任务创建通知发送成功');
                     
                    // 获取所有主管用户，并发送通知
                    const allUsers = await API.user.getAllActiveUsers();
                    if (allUsers.success) {
                        const managers = allUsers.data.filter(user => user.position === '主管');
                        for (const manager of managers) {
                            const managerNotification = `任务 "${task.title}" 已创建并分配给 ${task.assigneeName}。`;
                            await API.notification.createSystemNotification(
                                manager.id, 
                                managerNotification, 
                                'task', 
                                task.id
                            );
                        }
                    }
                } catch (notifyError) {
                    console.error('发送任务创建通知失败:', notifyError);
                }
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error('创建任务失败:', error);
            showNotification('保存任务到数据库失败: ' + error.message, 'error');
        } finally {
            hideLoading();
        }
    }

    /**
     * 导出历史任务到Excel
     */
    exportHistoryTasksToExcel() {
        if (!this.historyTasks || this.historyTasks.length === 0) {
            showNotification('没有可导出的历史任务数据', 'warning');
            return;
        }

        try {
            showLoading('正在准备导出数据...');

            // 准备导出数据
            const exportData = this.historyTasks.map(task => ({
                '任务内容': task.title || '无标题',
                '负责人': task.assigneeName || '未分配',
                '计划完成时间': task.plannedCompletionDate || '未设置',
                '实际完成时间': task.actualCompletionDate || '-',
                '状态': CONFIG.APP.TASK_STATUS_TEXT[task.status] || task.status,
                '优先级': task.priority || '普通',
                '进度': task.progress ? `${task.progress}%` : '0%',
                '创建时间': task.createdAt || ''
            }));

            // 创建工作簿和工作表
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.json_to_sheet(exportData);

            // 设置列宽
            const wscols = [
                {wch: 30}, // 任务内容
                {wch: 15}, // 负责人
                {wch: 20}, // 计划完成时间
                {wch: 20}, // 实际完成时间
                {wch: 15}, // 状态
                {wch: 10}, // 优先级
                {wch: 10}, // 进度
                {wch: 20}  // 创建时间
            ];
            worksheet['!cols'] = wscols;

            // 将工作表添加到工作簿
            XLSX.utils.book_append_sheet(workbook, worksheet, '历史任务');

            // 获取当前日期作为文件名的一部分
            const currentDate = new Date();
            const dateString = `${currentDate.getFullYear()}${String(currentDate.getMonth() + 1).padStart(2, '0')}${String(currentDate.getDate()).padStart(2, '0')}`;

            // 导出Excel文件
            XLSX.writeFile(workbook, `历史任务导出_${dateString}.xlsx`);

            showNotification('历史任务数据已成功导出', 'success');
        } catch (error) {
            console.error('导出历史任务失败:', error);
            showNotification('导出历史任务失败: ' + error.message, 'error');
        } finally {
            hideLoading();
        }
    }

    /**
     * 加载历史任务
     */
    async loadHistoryTasks(startDate, endDate) {
        try {
            showLoading('加载历史任务...');
            const response = await API.task.getHistoryTasks(startDate, endDate);

            if (response.success) {
                let allTasks = response.data || [];

                // 根据用户职位过滤任务
                let tasks = [];
                if (this.currentUser && this.currentUser.position !== '主管') {
                    // 普通员工只能看到自己负责的任务
                    tasks = allTasks.filter(task => task.assigneeId === this.currentUser.id);
                    console.log('普通员工视图，过滤后历史任务数量:', tasks.length);
                } else {
                    // 主管可以看到所有任务
                    tasks = allTasks;
                    console.log('主管视图，所有历史任务数量:', tasks.length);
                }

                // 存储历史任务数据供详情查看使用
                this.historyTasks = tasks;
                this.renderHistoryTasks(tasks);

                const countElement = Utils.DOM.getElementById('historyTaskCount');
                if (countElement) {
                    countElement.textContent = tasks.length;
                }

                showNotification(`找到 ${tasks.length} 条历史任务`, 'success');
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error('加载历史任务失败:', error);
            showNotification('加载历史任务失败: ' + error.message, 'error');
        } finally {
            hideLoading();
        }
    }

    /**
     * 渲染历史任务列表
     */
    renderHistoryTasks(tasks) {
        const tbody = Utils.DOM.getElementById('historyTaskTableBody');
        if (!tbody) return;

        // 存储历史任务数据供详情查看使用
        this.historyTasks = tasks;

        if (tasks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="padding: 0; border: none;">
                        <div class="empty-state">
                            <div class="empty-icon">📋</div>
                            <div class="empty-text">未找到符合条件的历史任务</div>
                            <div class="empty-description">请尝试调整日期范围或检查任务是否存在于其他时间段</div>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = tasks.map(task => `
            <tr>
                <td>${Utils.String.truncate(task.title, 30)}</td>
                <td>${task.assigneeName || '未分配'}</td>
                <td>${task.plannedCompletionDate}</td>
                <td>${task.actualCompletionDate || '-'}</td>
                <td>
                    <span class="status-tag ${task.status}">
                        ${CONFIG.APP.TASK_STATUS_TEXT[task.status] || task.status}
                    </span>
                </td>
                <td>
                    <button class="action-btn edit" onclick="editTask(${task.id})">查看详情</button>
                </td>
            </tr>
        `).join('');
    }

    /**
     * 加载指定日期范围内的任务
     */
    async loadTasksInDateRange(startDate, endDate) {
        try {
            showLoading('加载任务数据...');
            const response = await API.task.getHistoryTasks(startDate, endDate);

            if (response.success) {
                let allTasks = response.data || [];

                // 调试任务数据结构
                console.log('📋 任务数据:', allTasks);
                if (allTasks.length > 0) {
                    console.log('📋 第一个任务的结构:', allTasks[0]);
                    console.log('📋 任务字段:', Object.keys(allTasks[0]));
                }

                // 根据用户职位过滤任务
                let tasks = [];
                if (this.currentUser && this.currentUser.position !== '主管') {
                    // 普通员工只能看到自己负责的任务
                    tasks = allTasks.filter(task => task.assigneeId === this.currentUser.id);
                    console.log('普通员工视图，过滤后任务数量:', tasks.length);
                } else {
                    // 主管可以看到所有任务
                    tasks = allTasks;
                    console.log('主管视图，所有任务数量:', tasks.length);
                }

                // 根据当前页面选择存储和渲染方法
                if (this.currentPage === 'pageHistory') {
                    // 历史任务页面：存储到 historyTasks
                    this.historyTasks = tasks;
                    this.renderHistoryTasks(tasks);
                } else {
                    // 其他页面：存储到 tasks
                    this.tasks = tasks;
                    this.allTasks = [...tasks]; // 保存过滤后的任务副本用于筛选
                    this.renderTaskList();
                }

                // 调试信息
                console.log('ganttManager:', this.ganttManager);
                console.log('ganttManager.setTasks:', this.ganttManager ? this.ganttManager.setTasks : 'ganttManager is null');

                if (this.ganttManager && typeof this.ganttManager.setTasks === 'function' && this.currentPage !== 'pageHistory') {
                    // 传递用户选择的日期范围给甘特图（仅非历史页面）
                    const dateRange = { start: startDate, end: endDate };
                    console.log('🎯 传递日期范围给甘特图:', dateRange);
                    this.ganttManager.setTasks(this.tasks, dateRange);
                } else {
                    console.warn('甘特图暂时不可用或当前为历史页面，仅显示任务列表');
                    // 临时跳过甘特图更新
                }

                showNotification(`找到 ${tasks.length} 个任务`, 'success');
            } else {
                throw new Error(response.message || '加载任务失败');
            }
        } catch (error) {
            console.error('加载指定日期范围任务失败:', error);
            showNotification('加载任务失败: ' + error.message, 'error');
        } finally {
            hideLoading();
        }
    }

    /**
     * 加载上周任务
     */
    async loadPrevWeekTasks() {
        try {
            showLoading('加载上周任务...');

            // 计算上周的日期范围
            const today = new Date();
            const day = today.getDay() || 7; // 0是周日，转换为7
            const currentMonday = new Date(today);
            currentMonday.setDate(today.getDate() - day + 1); // 本周一

            const prevMonday = new Date(currentMonday);
            prevMonday.setDate(currentMonday.getDate() - 7); // 上周一

            const prevSunday = new Date(prevMonday);
            prevSunday.setDate(prevMonday.getDate() + 6); // 上周日

            const startDate = Utils.Date.formatDate(prevMonday);
            const endDate = Utils.Date.formatDate(prevSunday);

            console.log('🎯 加载上周任务，日期范围:', startDate, '到', endDate);

            // 设置日期范围显示
            const dateRangeElement = Utils.DOM.getElementById('prevWeekDateRange');
            if (dateRangeElement) {
                dateRangeElement.textContent = `${startDate} - ${endDate}`;
            }

            // 1. 加载上周任务
            const tasksResponse = await API.task.getHistoryTasks(startDate, endDate);

            if (!tasksResponse.success) {
                throw new Error(tasksResponse.message);
            }

            let allTasks = tasksResponse.data || [];

            // 根据用户职位过滤任务
            let tasks = [];
            if (this.currentUser && this.currentUser.position !== '主管') {
                // 普通员工只能看到自己负责的任务
                tasks = allTasks.filter(task => task.assigneeId === this.currentUser.id);
                console.log('普通员工视图，过滤后上周任务数量:', tasks.length);
            } else {
                // 主管可以看到所有任务
                tasks = allTasks;
                console.log('主管视图，所有上周任务数量:', tasks.length);
            }

            // 2. 加载本周任务用于对比
            const currentWeekResponse = await API.task.getCurrentWeekTasks();
            const currentWeekTasks = currentWeekResponse.success ? currentWeekResponse.data || [] : [];

            // 3. 分析延续任务
            const continuedTasks = this.analyzeContinuedTasks(tasks, currentWeekTasks);

            // 4. 渲染任务和统计
            this.renderPrevWeekTasks(tasks, continuedTasks);
            this.updatePrevWeekStats(tasks, currentWeekTasks);

            showNotification(`找到 ${tasks.length} 个上周任务`, 'success');
        } catch (error) {
            console.error('加载上周任务失败:', error);
            showNotification('加载上周任务失败: ' + error.message, 'error');
        } finally {
            hideLoading();
        }
    }

    /**
     * 分析从上周延续到本周的任务
     */
    analyzeContinuedTasks(prevWeekTasks, currentWeekTasks) {
        const continuedTasks = [];

        // 创建本周任务标题的集合用于快速查找
        const currentWeekTitles = new Set(currentWeekTasks.map(t => t.title));

        // 检查上周未完成的任务是否在本周继续
        prevWeekTasks.forEach(task => {
            if (task.status !== 'completed' && currentWeekTitles.has(task.title)) {
                continuedTasks.push(task);
            }
        });

        return continuedTasks;
    }

    /**
     * 渲染上周任务列表
     */
    renderPrevWeekTasks(tasks, continuedTasks = []) {
        const tbody = Utils.DOM.getElementById('prevWeekTaskTableBody');
        if (!tbody) return;

        if (tasks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <div class="empty-content">
                            <div class="empty-illustration">
                                <svg class="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                                </svg>
                            </div>
                            <h3 class="empty-title">上周暂无任务记录</h3>
                            <p class="empty-description">看起来上周是个轻松的一周呢！🌟</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = tasks.map(task => {
            // 检查是否是延续任务
            const isContinued = continuedTasks.some(t => t.id === task.id);

            return `
                <tr class="${isContinued ? 'continued-task' : ''}">
                    <td>
                        ${Utils.String.truncate(task.title, 30)}
                        ${isContinued ? '<span class="continued-badge">延续</span>' : ''}
                    </td>
                    <td>${task.assigneeName || '未分配'}</td>
                    <td>${task.plannedCompletionDate || '未设置'}</td>
                    <td>
                        <span class="status-tag ${task.status}">
                            ${CONFIG.APP.TASK_STATUS_TEXT[task.status] || task.status}
                        </span>
                    </td>
                    <td>
                        <div class="progress-container">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${task.progress || 0}%"></div>
                            </div>
                            <span class="progress-text">${task.progress || 0}%</span>
                        </div>
                    </td>
                    <td>
                        <button class="action-btn edit" onclick="editTask(${task.id})">查看详情</button>
                    </td>
                </tr>
            `;
        }).join('');

        // 添加延续任务说明
        if (continuedTasks.length > 0) {
            const infoRow = document.createElement('tr');
            infoRow.innerHTML = `
                <td colspan="6" class="continued-info">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                    </svg>
                    有 ${continuedTasks.length} 个任务从上周延续到本周
                </td>
            `;
            tbody.appendChild(infoRow);
        }
    }

    /**
     * 更新上周任务统计数据
     */
    updatePrevWeekStats(prevWeekTasks, currentWeekTasks = []) {
        // 上周任务统计
        const prevWeekTotal = prevWeekTasks.length;
        const prevWeekCompleted = prevWeekTasks.filter(t => t.status === 'completed').length;
        const prevWeekCompletionRate = prevWeekTotal > 0 ? Math.round((prevWeekCompleted / prevWeekTotal) * 100) : 0;

        // 本周任务统计(用于对比)
        const currentWeekTotal = currentWeekTasks.length;
        const currentWeekCompleted = currentWeekTasks.filter(t => t.status === 'completed').length;

        // 更新统计卡片
        Utils.DOM.getElementById('prevWeekTotalCount').textContent = prevWeekTotal;
        Utils.DOM.getElementById('prevWeekCompletedCount').textContent = prevWeekCompleted;
        Utils.DOM.getElementById('prevWeekCompletionRate').textContent = `${prevWeekCompletionRate}%`;
        Utils.DOM.getElementById('prevWeekTaskCount').textContent = `${prevWeekTotal} 个任务`;

        // 更新对比数据
        Utils.DOM.getElementById('prevWeekComparison').innerHTML = `
            <div class="comparison-item ${currentWeekTotal > prevWeekTotal ? 'increase' : 'decrease'}">
                <span class="comparison-label">任务总数:</span>
                <span class="comparison-value">
                    ${prevWeekTotal} → ${currentWeekTotal}
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="${currentWeekTotal > prevWeekTotal ? 'M7 14l5-5 5 5z' : 'M7 10l5 5 5-5z'}"/>
                    </svg>
                    ${Math.abs(currentWeekTotal - prevWeekTotal)}
                </span>
            </div>
            <div class="comparison-item ${currentWeekCompleted > prevWeekCompleted ? 'increase' : 'decrease'}">
                <span class="comparison-label">完成数量:</span>
                <span class="comparison-value">
                    ${prevWeekCompleted} → ${currentWeekCompleted}
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="${currentWeekCompleted > prevWeekCompleted ? 'M7 14l5-5 5 5z' : 'M7 10l5 5 5-5z'}"/>
                    </svg>
                    ${Math.abs(currentWeekCompleted - prevWeekCompleted)}
                </span>
            </div>
        `;

        // 绘制饼图
        this.renderTaskCompletionChart({
            completed: prevWeekCompleted,
            inProgress: prevWeekTasks.filter(t => t.status === 'in-progress').length,
            notStarted: prevWeekTasks.filter(t => t.status === 'not-started').length,
            notNormal: prevWeekTasks.filter(t => t.status === 'not-normal').length,
            total: prevWeekTotal
        });

        // 生成周报摘要
        this.generateWeeklySummary(prevWeekTasks, currentWeekTasks);
    }

    /**
     * 生成周报摘要
     */
    generateWeeklySummary(prevWeekTasks, currentWeekTasks) {
        const summaryContainer = Utils.DOM.getElementById('weeklySummary');
        if (!summaryContainer) return;

        const completedTasks = prevWeekTasks.filter(t => t.status === 'completed');
        const inProgressTasks = prevWeekTasks.filter(t => t.status === 'in-progress');
        const continuedTasks = this.analyzeContinuedTasks(prevWeekTasks, currentWeekTasks);

        // 按负责人分组统计
        const assigneeStats = {};
        prevWeekTasks.forEach(task => {
            const assignee = task.assigneeName || '未分配';
            if (!assigneeStats[assignee]) {
                assigneeStats[assignee] = { total: 0, completed: 0 };
            }
            assigneeStats[assignee].total++;
            if (task.status === 'completed') {
                assigneeStats[assignee].completed++;
            }
        });

        // 生成HTML
        summaryContainer.innerHTML = `
            <div class="summary-section">
                <h3 class="summary-title">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                    </svg>
                    上周工作总结
                </h3>
                <div class="summary-content">
                    <p>上周共完成 <strong>${completedTasks.length}</strong> 个任务，有 <strong>${inProgressTasks.length}</strong> 个任务仍在进行中。</p>
                    ${continuedTasks.length > 0 ?
                        `<p>其中 <strong>${continuedTasks.length}</strong> 个任务延续到本周继续处理。</p>` :
                        '<p>所有任务均已处理完成，没有延续到本周的任务。</p>'
                    }
                </div>
            </div>

            <div class="summary-section">
                <h3 class="summary-title">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                    </svg>
                    团队成员完成情况
                </h3>
                <div class="summary-content">
                    <ul class="assignee-stats">
                        ${Object.entries(assigneeStats).map(([assignee, stats]) => `
                            <li>
                                <span class="assignee-name">${assignee}</span>
                                <span class="assignee-stats">
                                    <span class="completed">${stats.completed}</span> /
                                    <span class="total">${stats.total}</span>
                                    <span class="rate">(${Math.round((stats.completed / stats.total) * 100)}%)</span>
                                </span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            </div>

            <div class="summary-actions">
                <button class="btn btn-primary" onclick="exportWeeklyReport()">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                        <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
                    </svg>
                    导出周报
                </button>
            </div>
        `;
    }

    /**
     * 显示消息通知页面
     */
   showNotificationsPage() {
       this.showPage('pageNotifications');
       this.loadNotifications();
       this.startNotificationPolling();
       
       // 添加全部标记为已读按钮的事件监听
       const markAllBtn = Utils.DOM.getElementById('markAllAsReadBtn');
       if (markAllBtn) {
           markAllBtn.onclick = () => this.markAllAsRead();
       }

       
       // 添加通知过滤下拉框的事件监听
       const filterSelect = Utils.DOM.getElementById('notificationFilter');
       if (filterSelect) {
           filterSelect.onchange = () => this.filterNotifications(filterSelect.value);
       }
   }

   /**
    * 加载通知消息
    */
   async loadNotifications() {
       const that = this;
       try {
           console.log('app.loadNotifications 开始执行:');
           console.log('当前用户信息:', this.currentUser);
           
           showLoading('加载通知消息...');

           // 获取所有通知，不分页
           const response = await API.notification.getUserNotifications(this.currentUser.id, 1, 1000);
           console.log('通知列表API返回结果:', response);

           if (response.success) {
               this.notifications = response.data || [];
               this.notificationTotal = response.totalElements || 0;
               
               console.log('成功加载通知列表:', this.notifications.length, '条消息');
               
               this.renderNotifications(this.notifications);

               // 更新未读计数
               this.updateUnreadCount();
           } else {
               console.error('通知列表API返回业务错误:', response.message);
               throw new Error(response.message);
           }
       } catch (error) {
           console.error('加载通知失败:', error);
           showNotification('加载通知失败: ' + error.message, 'error');
       } finally {
           hideLoading();
       }
   }

   /**
    * 初始化通知分页 - 已移除分页功能
    */
   initNotificationPagination() {
       // 分页功能已移除，此方法保留用于向后兼容
       console.log('分页功能已移除，所有通知一次性显示');
   }

   /**
    * 格式化通知时间
    */
   formatNotificationTime(timeString) {
       try {
           let date = new Date(timeString);
           
           // 检查日期是否有效
           if (isNaN(date.getTime())) {
               return '时间未知';
           }

           const now = new Date();
           const diffMs = now - date;
           const diffSecs = Math.floor(diffMs / 1000);
           const diffMins = Math.floor(diffSecs / 60);
           const diffHours = Math.floor(diffMins / 60);
           const diffDays = Math.floor(diffHours / 24);

           // 根据时间差返回不同格式
           if (diffSecs < 60) {
               return '刚刚';
           } else if (diffMins < 60) {
               return `${diffMins}分钟前`;
           } else if (diffHours < 24) {
               return `${diffHours}小时前`;
           } else if (diffDays < 30) {
               return `${diffDays}天前`;
           } else {
               // 格式化日期为 MM-DD HH:mm 格式
               const month = (date.getMonth() + 1).toString().padStart(2, '0');
               const day = date.getDate().toString().padStart(2, '0');
               const hours = date.getHours().toString().padStart(2, '0');
               const minutes = date.getMinutes().toString().padStart(2, '0');
               return `${month}-${day} ${hours}:${minutes}`;
           }
       } catch (error) {
           console.error('格式化通知时间失败:', error);
           return '时间未知';
       }
   }

   /**
    * 获取通知图标SVG
    */
   getNotificationIconSvg(iconClass) {
       switch(iconClass) {
           case 'assignment':
               return `<path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/>`;
           case 'deadline':
               return `<path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm4.24 16L12 15.45 7.77 18l1.12-4.81-3.73-3.23 4.92-.42L12 5l1.92 4.53 4.92.42-3.73 3.23L16.23 18z"/>`;
           case 'system':
               return `<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>`;
           default:
               return `<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>`;
       }
   }

   /**
    * 渲染通知列表
    */
   renderNotifications(notifications) {
       const self = this; // 保存this引用
       const container = Utils.DOM.getElementById('notificationsContainer');
       if (!container) return;

       if (notifications.length === 0) {
           container.innerHTML = `
               <div class="empty-content">
                   <div class="empty-illustration">
                       <svg class="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                           <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                       </svg>
                   </div>
                   <h3 class="empty-title">暂无通知消息</h3>
                   <p class="empty-description">当前没有新的系统通知</p>
               </div>
           `;
           return;
       }

       // 按时间倒序排列
       notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

       // 保存已存在的元素（分类筛选器等）
       const existingElements = Array.from(container.children);
        
       // 清空容器
       container.innerHTML = '';
        
       // 在最顶部添加标题和操作按钮
           const headerContainer = Utils.DOM.createElement('div', {
               className: 'notification-header-container'
           });
           container.appendChild(headerContainer);
        
           // 重新添加分类筛选器
       const categoryFilter = existingElements.find(el => el.className.includes('notification-category-filter'));
       if (categoryFilter) {
           container.appendChild(categoryFilter);
       } else {
           // 如果不存在，创建新的分类筛选器
           const newCategoryFilter = Utils.DOM.createElement('div', {
               className: 'notification-category-filter',
               style: 'margin: 15px 0; gap: 10px; display: flex;'
           });
           newCategoryFilter.innerHTML = `
               <button class="notification-filter-btn active" data-type="all" onclick="app.filterNotifications('all')" style="margin-left: 10px;">全部通知</button>
               <button class="notification-filter-btn" data-type="task" onclick="app.filterNotifications('task')">任务通知</button>
               <button class="notification-filter-btn" data-type="system" onclick="app.filterNotifications('system')">系统消息</button>
           `;
           container.appendChild(newCategoryFilter);
       }

       const notificationList = Utils.DOM.createElement('div', {
           className: 'notification-list'
       });

       // 添加分类标签
       const categories = {
           'task': '任务通知',
           'system': '系统消息',
           'reminder': '提醒通知'
       };

       let currentCategory = null;

       notifications.forEach(notification => {
           // 如果分类变化，添加分类标题
           if (notification.type !== currentCategory) {
               currentCategory = notification.type;
               const categoryHeader = Utils.DOM.createElement('div', {
                   className: 'notification-category',
                   textContent: categories[currentCategory] || '其他通知'
               });
               notificationList.appendChild(categoryHeader);
           }

           const item = Utils.DOM.createElement('div', {
               className: `notification-item ${!notification.isRead ? 'unread' : ''}`,
               'data-id': notification.id
           });

           // 根据通知类型设置图标和颜色
           let iconClass = '';
           let iconColor = '';
           switch (notification.type) {
               case 'task':
                   iconClass = 'assignment';
                   iconColor = '#4285f4';
                   break;
               case 'reminder':
                   iconClass = 'deadline';
                   iconColor = '#ff9800';
                   break;
               case 'system':
                   iconClass = 'system';
                   iconColor = '#34a853';
                   break;
               default:
                   iconClass = 'default';
                   iconColor = '#9aa0a6';
           }

           item.style.position = 'relative';
           item.style.paddingRight = '80px'; // 为操作按钮留出空间
           item.innerHTML = `
               <div class="notification-icon" style="background-color: ${iconColor}20; color: ${iconColor}">
                   <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                       ${self.getNotificationIconSvg(iconClass)}
                   </svg>
               </div>
               <div class="notification-content">
                   <div class="notification-header">
                       <h4 class="notification-title">${notification.title}</h4>
                       <span class="notification-time">${this.formatNotificationTime(notification.createdAt)}</span>
                   </div>
                   <p class="notification-message">${notification.content}</p>
                   ${notification.taskId ? `<div class="notification-task-link">
                       <button class="btn btn-link" onclick="app.viewTaskDetail(${notification.taskId})">查看任务</button>
                   </div>` : ''}
               </div>
               <div class="notification-actions" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%);">
                   ${!notification.isRead ? `<button class="btn btn-sm btn-success" onclick="app.markAsRead('${notification.id}')" title="标记为已读">
                       <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                           <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                       </svg>
                   </button>` : ''}
                   <button class="btn btn-sm btn-danger" onclick="app.deleteNotification('${notification.id}')" title="删除通知">
                       <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                           <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                       </svg>
                   </button>
               </div>
           `;

           notificationList.appendChild(item);
       });

       // 添加通知列表
       container.appendChild(notificationList);

       // 移除分页容器，所有通知一次性显示
   }
   
   /**
     * 过滤通知
     */
    filterNotifications(filterType) {
        // 确保有通知数据
        if (!this.notifications || this.notifications.length === 0) {
            return;
        }
        
        // 根据过滤类型过滤通知
        let filteredNotifications = [];
        
        switch (filterType) {
            case 'all':
                filteredNotifications = this.notifications;
                break;
            case 'task':
                filteredNotifications = this.notifications.filter(n => n.type === 'task');
                break;
            case 'system':
                filteredNotifications = this.notifications.filter(n => n.type === 'system');
                break;
            case 'reminder':
                filteredNotifications = this.notifications.filter(n => n.type === 'reminder');
                break;
            case 'unread':
                filteredNotifications = this.notifications.filter(n => !n.isRead);
                break;
            default:
                filteredNotifications = this.notifications;
        }
        
        // 更新按钮样式
        document.querySelectorAll('.notification-filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
        // 给当前点击的按钮添加active类
        event.currentTarget.classList.add('active');

        // 这里添加实际过滤通知的逻辑
        console.log('过滤类型:', filterType);
        
        // 重新渲染过滤后的通知
        this.renderNotifications(filteredNotifications);
    }

   /**
     * 更新未读通知计数显示
     */
    async updateUnreadCount(count) {
        // 如果没有传入计数，则从API获取
        if (count === undefined && this.currentUser) {
            try {
                const response = await API.notification.getUnreadNotificationCount(this.currentUser.id);
                if (response.success) {
                    count = response.data || 0;
                }
            } catch (error) {
                console.error('获取未读通知计数失败:', error);
                // 尝试从当前加载的通知中计算未读数
                if (this.notifications) {
                    count = this.notifications.filter(n => !n.isRead).length;
                } else {
                    count = 0;
                }
            }
        }
        
        const unreadBadge = Utils.DOM.getElementById('unreadBadge');
        if (unreadBadge) {
            if (count > 0) {
                unreadBadge.textContent = count;
                unreadBadge.style.display = 'inline';
            } else {
                unreadBadge.style.display = 'none';
            }
        }
    }

   /**
    * 启动通知轮询
    */
   startNotificationPolling() {
       // 先停止之前的轮询
       if (this.notificationPolling) {
           clearInterval(this.notificationPolling);
       }

       // 每1分钟检查一次新通知
       this.notificationPolling = setInterval(async () => {
           try {
               const response = await API.notification.getUnreadNotificationCount(this.currentUser.id);
               if (response.success && response.data > 0) {
                   // 更新未读计数
                   this.updateUnreadCount(response.data);

                   // 如果当前在通知页面，刷新列表
                   if (this.currentPage === 'pageNotifications') {
                       this.loadNotifications(this.notificationPage);
                   } else {
                       // 否则显示新通知提示
                       showNotification(`您有 ${response.data} 条未读通知`, 'info');
                   }

                   // 发送钉钉通知
                   if (navigator.userAgent.toLowerCase().includes('dingtalk')) {
                       API.notification.sendDingTalkNotification(
                           this.currentUser.id,
                           `您有 ${response.data} 条未读通知，请及时处理`
                       );
                   }
               }
           } catch (error) {
               console.error('通知轮询失败:', error);
           }
       }, 5 * 60 * 1000); // 5分钟
   }

   /**
    * 查看任务详情
    */
   viewTaskDetail(taskId) {
       if (typeof editTask === 'function') {
           editTask(taskId);
       }
   }

   /**
    * 标记通知为已读
    */
   async markAsRead(notificationId) {
       try {
           const response = await API.notification.markAsRead(notificationId);

           if (response.success) {
               showNotification('已标记为已读', 'success');
               await this.loadNotifications(this.notificationPage);
               // 更新未读计数
               this.updateUnreadCount();
           } else {
               throw new Error(response.message);
           }
       } catch (error) {
           console.error('标记为已读失败:', error);
           showNotification('操作失败: ' + error.message, 'error');
       }
   }

   /**
    * 删除通知
    */
   async deleteNotification(notificationId) {
       if (!confirm('确定要删除这条通知吗？')) return;

       try {
           const response = await API.notification.deleteNotification(notificationId);

           if (response.success) {
               showNotification('通知已删除', 'success');
               await this.loadNotifications(this.notificationPage);
               // 更新未读计数
               this.updateUnreadCount();
           } else {
               throw new Error(response.message);
           }
       } catch (error) {
           console.error('删除通知失败:', error);
           showNotification('删除失败: ' + error.message, 'error');
       }
   }

   /**
    * 全部标记为已读
    */
   async markAllAsRead() {
       try {
           const response = await API.notification.markAllAsRead(this.currentUser.id);

           if (response.success) {
               showNotification('所有通知已标记为已读', 'success');
               await this.loadNotifications(this.notificationPage);
               // 更新未读计数
               this.updateUnreadCount();
           } else {
               throw new Error(response.message);
           }
       } catch (error) {
           console.error('批量标记失败:', error);
           showNotification('操作失败: ' + error.message, 'error');
       }
   }

   /**
    * 删除所有已读通知
    */
   async deleteAllRead() {
       if (!confirm('确定要删除所有已读通知吗？')) return;

       try {
           // 获取所有已读通知ID
           const readNotifications = this.notifications.filter(n => n.isRead).map(n => n.id);

           if (readNotifications.length === 0) {
               showNotification('没有可删除的已读通知', 'info');
               return;
           }
           
           console.log('开始删除已读通知 - 总数:', readNotifications.length);
           console.log('所有已读通知ID列表:', readNotifications);
           
           // 批量删除通知，每次最多删除10个
           const batchSize = 10;
           let deletedCount = 0;
           
           // 分批处理通知ID
           for (let i = 0; i < readNotifications.length; i += batchSize) {
               const batchIds = readNotifications.slice(i, i + batchSize);
               const batchNumber = Math.floor(i / batchSize) + 1;
               const totalBatches = Math.ceil(readNotifications.length / batchSize);
               
               console.log(`处理批次 ${batchNumber}/${totalBatches}: ID列表:`, batchIds);
               
               try {
                   const startTime = Date.now();
                   const response = await API.notification.deleteMultipleNotifications(batchIds);
                   const endTime = Date.now();
                   
                   console.log(`批次 ${batchNumber} 响应:`, response);
                   console.log(`批次 ${batchNumber} 处理时间: ${endTime - startTime}ms`);
                   
                   if (response.success) {
                       deletedCount += batchIds.length;
                       console.log(`批次 ${batchNumber} 成功删除 ${batchIds.length} 条通知，累计删除: ${deletedCount}`);
                   } else {
                       console.error(`批次 ${batchNumber} 失败:`, response.message);
                       throw new Error(response.message || '批量删除通知失败');
                   }
               } catch (batchError) {
                   console.error(`处理批次 ${batchNumber} 时出错:`, batchError);
                   throw batchError;
               }
           }

           console.log('删除已读通知完成 - 总共成功删除:', deletedCount);
           showNotification('已删除 ' + deletedCount + ' 条已读通知', 'success');
           await this.loadNotifications(this.notificationPage);
           // 更新未读计数
           this.updateUnreadCount();
       } catch (error) {
           console.error('清除通知失败 - 详细错误:', error);
           showNotification('操作失败: ' + error.message, 'error');
       }
   }
   
   /**
    * 更新底部导航的未读通知计数 - 已被带参数的updateUnreadCount方法取代
    * 保留此方法的兼容性实现
    */
   updateUnreadCount() {
       // 确保不会递归调用自身，直接执行API获取逻辑
       if (this.currentUser) {
           // 使用API获取未读计数，不加载完整通知列表
           API.notification.getUnreadNotificationCount(this.currentUser.id)
               .then(response => {
                   const count = response.success ? (response.data || 0) : 0;
                   const unreadBadge = Utils.DOM.getElementById('unreadBadge');
                   if (unreadBadge) {
                       if (count > 0) {
                           unreadBadge.textContent = count;
                           unreadBadge.style.display = 'inline-block';
                       } else {
                           unreadBadge.style.display = 'none';
                       }
                   }
               })
               .catch(error => {
                   console.error('获取未读通知计数失败:', error);
               });
       }
   }
   
   /**

    /**
     * 查看任务详情
     */
    renderPrevWeekTasks(tasks) {
        const tbody = Utils.DOM.getElementById('prevWeekTaskTableBody');
        if (!tbody) return;

        if (tasks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <div class="empty-content">
                            <div class="empty-illustration">
                                <svg class="empty-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                                </svg>
                            </div>
                            <h3 class="empty-title">上周暂无任务记录</h3>
                            <p class="empty-description">看起来上周是个轻松的一周呢</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = tasks.map(task => `
            <tr>
                <td>${Utils.String.truncate(task.title, 30)}</td>
                <td>${task.assigneeName || '未分配'}</td>
                <td>${task.plannedCompletionDate || '未设置'}</td>
                <td>
                    <span class="status-tag ${task.status}">
                        ${CONFIG.APP.TASK_STATUS_TEXT[task.status] || task.status}
                    </span>
                </td>
                <td>
                    <div class="progress-container">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${task.progress || 0}%"></div>
                        </div>
                        <span class="progress-text">${task.progress || 0}%</span>
                    </div>
                </td>
                <td>
                    <button class="action-btn edit" onclick="editTask(${task.id})">查看详情</button>
                </td>
            </tr>
        `).join('');
    }

    /**
     * 更新上周任务统计数据
     */
    updatePrevWeekStats(tasks) {
        const totalCount = tasks.length;
        const completedCount = tasks.filter(task => task.status === 'completed').length;
        const inProgressCount = tasks.filter(task => task.status === 'in-progress').length;
        const notStartedCount = tasks.filter(task => task.status === 'not-started').length;
        const notNormalCount = tasks.filter(task => task.status === 'not-normal').length;
        const avgProgress = totalCount > 0 ? Math.round(tasks.reduce((sum, task) => sum + (task.progress || 0), 0) / totalCount) : 0;

        // 更新统计卡片
       const totalElement = Utils.DOM.getElementById('prevWeekTotalCount');
       const completedElement = Utils.DOM.getElementById('prevWeekCompletedCount');
       const avgProgressElement = Utils.DOM.getElementById('prevWeekAvgProgress');
       const taskCountElement = Utils.DOM.getElementById('prevWeekTaskCount');

       if (totalElement) totalElement.textContent = totalCount;
       if (completedElement) completedElement.textContent = completedCount;
       if (avgProgressElement) avgProgressElement.textContent = `${avgProgress}%`;
       if (taskCountElement) taskCountElement.textContent = `${totalCount} 个任务`;

       // 绘制饼图
       this.renderTaskCompletionChart({
           completed: completedCount,
           inProgress: inProgressCount,
           notStarted: notStartedCount,
           notNormal: notNormalCount,
           total: totalCount
       });
    }

    /**
     * 渲染任务完成情况饼图
     */
    renderTaskCompletionChart(stats) {
        const canvas = Utils.DOM.getElementById('taskCompletionChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 10;

        // 清除画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 数据
        const data = [
            { value: stats.completed, color: '#10B981', label: '已完成' },
            { value: stats.inProgress, color: '#3B82F6', label: '进行中' },
            { value: stats.notStarted, color: '#9CA3AF', label: '未开始' },
            { value: stats.notNormal, color: '#EF4444', label: '异常' }
        ];

        // 过滤掉值为0的项目
        const filteredData = data.filter(item => item.value > 0);

        if (filteredData.length === 0) {
            // 如果没有任务，显示一个灰色的圆圈
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            ctx.fillStyle = '#E5E7EB';
            ctx.fill();
            ctx.strokeStyle = '#D1D5DB';
            ctx.lineWidth = 2;
            ctx.stroke();
            return;
        }

        // 计算总值
        const total = filteredData.reduce((sum, item) => sum + item.value, 0);

        // 绘制饼图
        let startAngle = -Math.PI / 2; // 从顶部开始

        filteredData.forEach(item => {
            const sliceAngle = (item.value / total) * 2 * Math.PI;

            // 绘制扇形
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
            ctx.closePath();
            ctx.fillStyle = item.color;
            ctx.fill();

            // 绘制边框
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();

            startAngle += sliceAngle;
        });

        // 绘制中心圆（可选，创建环形图效果）
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.4, 0, 2 * Math.PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // 在中心显示总数
        ctx.fillStyle = '#374151';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stats.total.toString(), centerX, centerY);

        // 更新图例
        this.updateChartLegend(filteredData);
    }

    /**
     * 更新图表图例
     */
    updateChartLegend(data) {
        const legendContainer = Utils.DOM.getElementById('chartLegend');
        if (!legendContainer) return;

        legendContainer.innerHTML = data.map(item => `
            <div class="legend-item">
                <div class="legend-color" style="background-color: ${item.color}"></div>
                <span class="legend-text">${item.label}: ${item.value}</span>
            </div>
        `).join('');
    }

    /**
     * 刷新数据
     */
    async refresh() {
        await this.loadCurrentWeekTasks();
        showNotification('数据刷新成功', 'success');
    }

    /**
     * 设置列表快速日期范围
     */
    setListQuickDateRange(days) {
        const ganttStartInput = Utils.DOM.getElementById('ganttStartDate');
        const ganttEndInput = Utils.DOM.getElementById('ganttEndDate');
        const listStartInput = Utils.DOM.getElementById('listStartDate');
        const listEndInput = Utils.DOM.getElementById('listEndDate');

        if (listStartInput && listEndInput) {
            const endDate = new Date();
            const startDate = new Date();
            // 修复：确保包含完整的天数，需要减去 (days - 1) 天
            startDate.setDate(endDate.getDate() - days + 1);

            const startDateStr = Utils.Date.formatDate(startDate);
            const endDateStr = Utils.Date.formatDate(endDate);

            // 同步更新甘特图和列表的日期选择器
            if (ganttStartInput && ganttEndInput) {
                ganttStartInput.value = startDateStr;
                ganttEndInput.value = endDateStr;
            }

            listStartInput.value = startDateStr;
            listEndInput.value = endDateStr;

            // 自动触发查询
            this.searchListTasks();
        }
    }

    /**
     * 列表任务查询
     */
    searchListTasks() {
        const ganttStartInput = Utils.DOM.getElementById('ganttStartDate');
        const ganttEndInput = Utils.DOM.getElementById('ganttEndDate');
        const listStartInput = Utils.DOM.getElementById('listStartDate');
        const listEndInput = Utils.DOM.getElementById('listEndDate');

        // 优先使用列表的日期值，如果没有则使用甘特图的日期值
        let startDate, endDate;

        if (listStartInput && listEndInput && listStartInput.value && listEndInput.value) {
            startDate = listStartInput.value;
            endDate = listEndInput.value;
        } else if (ganttStartInput && ganttEndInput && ganttStartInput.value && ganttEndInput.value) {
            startDate = ganttStartInput.value;
            endDate = ganttEndInput.value;
        } else {
            // 如果没有设置日期范围，使用当前周的范围
            const today = new Date();
            const day = today.getDay() || 7;
            const monday = new Date(today);
            monday.setDate(today.getDate() - day + 1);
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);

            startDate = Utils.Date.formatDate(monday);
            endDate = Utils.Date.formatDate(sunday);
        }

        if (startDate && endDate) {
            // 同步两个视图的日期选择器
            if (ganttStartInput && ganttEndInput) {
                ganttStartInput.value = startDate;
                ganttEndInput.value = endDate;
            }

            if (listStartInput && listEndInput) {
                listStartInput.value = startDate;
                listEndInput.value = endDate;
            }

            // 更新甘特图管理器中的日期范围
            if (this.ganttManager) {
                this.ganttManager.dateRange = {
                    start: startDate,
                    end: endDate
                };
                this.ganttManager.applyFilter();
            }

            // 加载任务数据
            this.loadTasksInDateRange(startDate, endDate);
        }
    }

    /**
     * 列表视图周导航
     */
    navigateListWeek(offset) {
        const startInput = Utils.DOM.getElementById('listStartDate');
        const endInput = Utils.DOM.getElementById('listEndDate');

        if (startInput && endInput) {
            const currentStart = new Date(startInput.value);
            const currentEnd = new Date(endInput.value);

            // 移动一周
            currentStart.setDate(currentStart.getDate() + (offset * 7));
            currentEnd.setDate(currentEnd.getDate() + (offset * 7));

            startInput.value = Utils.Date.formatDate(currentStart);
            endInput.value = Utils.Date.formatDate(currentEnd);

            // 自动触发查询
            this.searchListTasks();
        }
    }

    /**
     * 更新列表任务计数
     */
    updateListTaskCount(count) {
        const countElement = Utils.DOM.getElementById('listTaskCount');
        if (countElement) {
            countElement.textContent = count;
        }

        // 同时更新甘特图的任务计数
        const ganttCountElement = Utils.DOM.getElementById('taskCount');
        if (ganttCountElement) {
            ganttCountElement.textContent = count;
        }
    }

}

// 全局函数，供HTML中的onclick调用
function showCurrentWeekPage() {
    if (window.app) {
        window.app.showPage('pageCurrentWeek');
    }
    setActiveNavLink('主页');
}

function showHistoryPage() {
    if (window.app) {
        window.app.showPage('pageHistory');
    }
    setActiveNavLink('历史任务');
}

// 添加缺失的showNotificationsPage函数
function showNotificationsPage() {
    if (window.app) {
        window.app.showNotificationsPage();
    }
    setActiveNavLink('消息通知');
}

function showPrevWeekPage() {
    if (window.app) {
        window.app.showPage('pagePrevWeek');
        window.app.loadPrevWeekTasks();
    }
}

function showNewTaskPage() {
    if (window.app) {
        window.app.showPage('pageNewTask');
    }
}

function showUserManagementPage() {
    if (window.app) {
        window.app.showPage('pageUserManagement');
    }
}

function showAddUserForm() {
    const form = Utils.DOM.getElementById('addUserForm');
    if (form) {
        Utils.DOM.show(form);
    }
}

function hideAddUserForm() {
    const form = Utils.DOM.getElementById('addUserForm');
    if (form) {
        Utils.DOM.hide(form);
    }
}

function switchView(view) {
    if (window.app) {
        window.app.switchView(view);
    }
}


function navigateWeek(offset) {
    if (!window.app) return;
    const startInput = Utils.DOM.getElementById('ganttStartDate');
    const endInput = Utils.DOM.getElementById('ganttEndDate');
    const listStartInput = Utils.DOM.getElementById('listStartDate');
    const listEndInput = Utils.DOM.getElementById('listEndDate');
    let currentMonday;
    if (startInput?.value) {
        const d = new Date(startInput.value);
        const day = d.getDay() || 7;
        currentMonday = new Date(d);
        currentMonday.setDate(d.getDate() - day + 1);
    } else {
        const today = new Date();
        const day = today.getDay() || 7;
        currentMonday = new Date(today);
        currentMonday.setDate(today.getDate() - day + 1);
    }
    currentMonday.setDate(currentMonday.getDate() + 7 * offset);
    const nextSunday = new Date(currentMonday);
    nextSunday.setDate(currentMonday.getDate() + 6);

    const weekStartStr = Utils.Date.formatDate(currentMonday);
    const weekEndStr = Utils.Date.formatDate(nextSunday);

    if (startInput) startInput.value = weekStartStr;
    if (endInput) endInput.value = weekEndStr;

    // 同步更新列表日期选择器
    if (listStartInput) listStartInput.value = weekStartStr;
    if (listEndInput) listEndInput.value = weekEndStr;

    const rangeEl = Utils.DOM.getElementById('currentWeekRange');
    if (rangeEl) rangeEl.textContent = `${weekStartStr} - ${weekEndStr}`;

    API.task.getWeekTasks(weekStartStr).then(resp => {
        if (resp.success) {
            window.app.tasks = resp.data || [];
            window.app.renderTaskList();
            if (window.app.ganttManager) {
                window.app.ganttManager.setTasks(window.app.tasks, { start: weekStartStr, end: weekEndStr });
                // 更新任务计数
                window.app.ganttManager.updateTaskCount();
                // 同时更新列表任务计数
                window.app.updateListTaskCount(window.app.tasks.length);
            }
        } else {
            showNotification(resp.message || '加载周任务失败', 'error');
        }
    }).catch(err => {
        console.error(err);
        showNotification('加载周任务失败', 'error');
    });
}

function editTask(taskId) {
    console.log('查看任务详情:', taskId, '类型:', typeof taskId);
    console.log('当前任务列表:', window.app.tasks);
    console.log('历史任务列表:', window.app.historyTasks);

    // 先从当前任务中查找，再从历史任务中查找
    let task = null;

    // 在当前任务中查找
    if (window.app.tasks && window.app.tasks.length > 0) {
        task = window.app.tasks.find(t => {
            return t.id == taskId || t.id === String(taskId) || String(t.id) === String(taskId);
        });
    }

    // 如果当前任务中没找到，在历史任务中查找
    if (!task && window.app.historyTasks && window.app.historyTasks.length > 0) {
        task = window.app.historyTasks.find(t => {
            return t.id == taskId || t.id === String(taskId) || String(t.id) === String(taskId);
        });
        console.log('在历史任务中查找到:', task);
    }

    if (!task) {
        console.error('未找到任务，taskId:', taskId, '当前任务数量:', window.app.tasks?.length || 0, '历史任务数量:', window.app.historyTasks?.length || 0);
        showNotification('无该任务', 'error');
        return;
    }

    console.log('找到任务:', task);

    // 获取状态图标
    const getStatusIcon = (status) => {
        const icons = {
            'completed': '✅',
            'in_progress': '🔄',
            'pending': '⏳',
            'overdue': '⚠️'
        };
        return icons[status] || '📋';
    };

    // 获取优先级图标
    const getPriorityIcon = (priority) => {
        const icons = {
            'high': '🔴',
            'medium': '🟡',
            'low': '🟢'
        };
        return icons[priority] || '⚪';
    };

    // 显示任务详情弹窗（只读版本，用于历史任务）
    const modal = `
        <div class="modal-overlay" id="taskDetailModal" onclick="closeTaskDetail(event)">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>📋 任务详情</h3>
                    <button class="modal-close" onclick="closeTaskDetail()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="task-detail-grid">
                        <div class="detail-item">
                            <label>📝 任务标题</label>
                            <span>${task.title}</span>
                        </div>
                        <div class="detail-item">
                            <label>📄 任务描述</label>
                            <span>${task.content || '无描述'}</span>
                        </div>
                        <div class="detail-item">
                            <label>👤 负责人</label>
                            <span>${task.assigneeName}</span>
                        </div>
                        <div class="detail-item">
                            <label>👨‍💼 创建人</label>
                            <span>${task.creatorName}</span>
                        </div>
                        <div class="detail-item">
                            <label>📅 开始日期</label>
                            <span>${task.startDate}</span>
                        </div>
                        <div class="detail-item">
                            <label>🎯 计划完成日期</label>
                            <span>${task.plannedCompletionDate}</span>
                        </div>
                        <div class="detail-item">
                            <label>✅ 实际完成日期</label>
                            <span>${task.actualCompletionDate || '未完成'}</span>
                        </div>
                        <div class="detail-item">
                            <label>${getStatusIcon(task.status)} 任务状态</label>
                            <span class="status-tag ${task.status}">${task.statusText}</span>
                        </div>
                        <div class="detail-item">
                            <label>${getPriorityIcon(task.priority)} 优先级</label>
                            <span>${task.priorityText}</span>
                        </div>
                        <div class="detail-item">
                            <label>📊 进度</label>
                            <span>${task.progress || 0}%</span>
                        </div>
                        <div class="detail-item">
                            <label>⏰ 是否过期</label>
                            <span style="color: ${task.isOverdue ? '#ef4444' : '#10b981'}; font-weight: 600;">
                                ${task.isOverdue ? '⚠️ 是' : '✅ 否'}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>📏 持续天数</label>
                            <span>${task.durationDays} 天</span>
                        </div>
                        <div class="detail-item">
                            <label>🕐 创建时间</label>
                            <span>${task.createdAt}</span>
                        </div>
                        <div class="detail-item">
                            <label>🔄 更新时间</label>
                            <span>${task.updatedAt}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeTaskDetail()">关闭</button>
                </div>
            </div>
        </div>
    `;

    // 确保先移除已存在的弹窗
    const existingModal = document.getElementById('taskDetailModal');
    if (existingModal) {
        existingModal.remove();
    }

    // 添加到页面body的最后
    document.body.insertAdjacentHTML('beforeend', modal);

    // 确保弹窗在最顶层
    const newModal = document.getElementById('taskDetailModal');
    if (newModal) {
        newModal.style.zIndex = '9999';
        newModal.style.position = 'fixed';
    }
}

/**
 * 主页任务的可编辑详情弹窗
 */
async function editTaskWithUpdate(taskId) {
    console.log('编辑任务:', taskId);

    // 只从当前任务中查找
    let task = null;
    if (window.app.tasks && window.app.tasks.length > 0) {
        task = window.app.tasks.find(t => {
            return t.id == taskId || t.id === String(taskId) || String(t.id) === String(taskId);
        });
    }

    if (!task) {
        console.error('未找到任务，taskId:', taskId);
        showNotification('未找到指定任务', 'error');
        return;
    }

    console.log('找到任务:', task);

    // 获取用户列表用于负责人选择
    let users = [];
    try {
        const response = await API.user.getAllActiveUsers();
        if (response.success) {
            users = response.data || [];
        }
    } catch (error) {
        console.warn('获取用户列表失败:', error);
        users = []; // 如果获取失败，使用空数组
    }

    // 生成负责人选项
    let assigneeOptions = '';
    if (users.length === 0) {
        // 如果没有用户数据，显示当前负责人
        assigneeOptions = `<option value="${task.assigneeId}" selected>${task.assigneeName}</option>`;
    } else {
        assigneeOptions = users.map(user =>
            `<option value="${user.id}" ${user.id === task.assigneeId ? 'selected' : ''}>${user.name}</option>`
        ).join('');
    }

    // 显示可编辑任务详情弹窗
    const modal = `
        <div class="modal-overlay" id="taskDetailModal" onclick="closeTaskDetail(event)">
            <div class="modal-content task-edit-modal" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>📋 任务详情</h3>
                    <button class="modal-close" onclick="closeTaskDetail()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="taskUpdateForm" class="task-detail-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>📝 任务标题</label>
                                <input type="text" id="editTitle" value="${task.title}" class="form-input" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>📄 任务描述</label>
                                <textarea id="editContent" class="form-input" rows="3">${task.content || ''}</textarea>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>👤 负责人</label>
                                <select id="editAssignee" class="form-input" required>
                                    ${assigneeOptions}
                                </select>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>📊 任务状态</label>
                                <select id="editStatus" class="form-input" required>
                                    <option value="not-started" ${task.status === 'not-started' ? 'selected' : ''}>未开始</option>
                                    <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>进行中</option>
                                    <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>已完成</option>
                                    <option value="not-normal" ${task.status === 'not-normal' ? 'selected' : ''}>未正常进行</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>🎯 优先级</label>
                                <select id="editPriority" class="form-input" required>
                                    <option value="low" ${task.priority === 'low' ? 'selected' : ''}>低</option>
                                    <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>中</option>
                                    <option value="high" ${task.priority === 'high' ? 'selected' : ''}>高</option>
                                    <option value="urgent" ${task.priority === 'urgent' ? 'selected' : ''}>紧急</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>📈 进度</label>
                                <div class="progress-input-group">
                                    <input type="range" id="editProgress" min="0" max="100" value="${task.progress || 0}" class="progress-slider">
                                    <span id="progressValue" class="progress-value">${task.progress || 0}%</span>
                                </div>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>📅 开始日期</label>
                                <input type="date" id="editStartDate" value="${task.startDate}" class="form-input" required>
                            </div>
                            <div class="form-group">
                                <label>📅 计划完成日期</label>
                                <input type="date" id="editPlannedDate" value="${task.plannedCompletionDate}" class="form-input" required>
                            </div>
                        </div>
                        <div class="task-info-section">
                            <div class="info-item">
                                <label>👤 负责人:</label>
                                <span>${task.assigneeName}</span>
                            </div>
                            <div class="info-item">
                                <label>👨‍💼 创建人:</label>
                                <span>${task.creatorName}</span>
                            </div>
                            <div class="info-item">
                                <label>🕐 创建时间:</label>
                                <span>${task.createdAt}</span>
                            </div>
                            <div class="info-item">
                                <label>🔄 更新时间:</label>
                                <span>${task.updatedAt}</span>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeTaskDetail()">取消</button>
                    <button type="button" class="btn btn-primary" onclick="updateTask(${task.id})">保存更新</button>
                </div>
            </div>
        </div>
    `;

    // 确保先移除已存在的弹窗
    const existingModal = document.getElementById('taskDetailModal');
    if (existingModal) {
        existingModal.remove();
    }

    // 添加到页面body的最后
    document.body.insertAdjacentHTML('beforeend', modal);

    // 确保弹窗在最顶层
    const newModal = document.getElementById('taskDetailModal');
    if (newModal) {
        newModal.style.zIndex = '9999';
        newModal.style.position = 'fixed';

        // 添加进度滑块事件监听器
        const progressSlider = document.getElementById('editProgress');
        const progressValue = document.getElementById('progressValue');
        if (progressSlider && progressValue) {
            progressSlider.addEventListener('input', (e) => {
                progressValue.textContent = e.target.value + '%';
            });
        }

        // 添加状态变化事件监听器
        const statusSelect = document.getElementById('editStatus');
        if (statusSelect) {
            statusSelect.addEventListener('change', (e) => {
                const progressSlider = document.getElementById('editProgress');
                const progressValue = document.getElementById('progressValue');

                if (e.target.value === 'completed') {
                    progressSlider.value = 100;
                    progressValue.textContent = '100%';
                } else if (e.target.value === 'not-started') {
                    progressSlider.value = 0;
                    progressValue.textContent = '0%';
                }
            });
        }
    }
}

function closeTaskDetail(event) {
    if (event && event.target !== event.currentTarget) return;
    const modal = document.getElementById('taskDetailModal');
    if (modal) {
        modal.remove();
    }
}

/**
 * 更新任务到数据库
 */
async function updateTask(taskId) {
    console.log('开始更新任务，ID:', taskId);
    try {
        // 获取表单数据
        const title = document.getElementById('editTitle')?.value;
        const content = document.getElementById('editContent')?.value;
        const assigneeId = document.getElementById('editAssignee')?.value;
        const status = document.getElementById('editStatus')?.value;
        const priority = document.getElementById('editPriority')?.value;
        const progress = parseInt(document.getElementById('editProgress')?.value || 0);
        const startDate = document.getElementById('editStartDate')?.value;
        const plannedCompletionDate = document.getElementById('editPlannedDate')?.value;

        // 验证必填字段
        if (!title || !assigneeId || !status || !priority || !startDate || !plannedCompletionDate) {
            showNotification('请填写所有必填字段', 'warning');
            return;
        }

        // 构建更新数据
        const updateData = {
            title: title.trim(),
            content: content?.trim() || '',
            assigneeId: parseInt(assigneeId),
            status: status,
            priority: priority,
            progress: progress,
            startDate: startDate,
            plannedCompletionDate: plannedCompletionDate
        };

        console.log('更新任务数据:', updateData);
        showLoading('正在更新任务...');

        // 调用API更新任务
        const originalTask = await API.task.getTask(taskId);
        const response = await API.task.updateTask(taskId, updateData);

        if (response.success) {
            console.log('任务更新成功:', response.data);
            showNotification('任务已成功更新到数据库！', 'success');

            // 关闭弹窗
            closeTaskDetail();

            // 刷新任务列表
            if (window.app) {
                await window.app.searchListTasks();
            }
            
            // 发送任务更新通知
            try {
                const task = response.data;
                
                // 生成详细的变更描述
                let notificationContent = `任务 "${task.title}" 已更新：\n`;
                let hasChanges = false;
                
                if (originalTask.success && originalTask.data) {
                    const oldTask = originalTask.data;
                    
                    // 比较进度变更
                    if (oldTask.progress !== task.progress) {
                        notificationContent += `- 进度从 ${oldTask.progress}% 更新为 ${task.progress}%\n`;
                        hasChanges = true;
                    }
                    
                    // 比较优先级变更
                    if (oldTask.priority !== task.priority) {
                        notificationContent += `- 优先级更新为 ${task.priority}\n`;
                        hasChanges = true;
                    }
                    
                    // 比较状态变更
                    if (oldTask.status !== task.status) {
                        const oldStatusText = APP_CONFIG.TASK_STATUS_TEXT[oldTask.status] || oldTask.status;
                        const newStatusText = APP_CONFIG.TASK_STATUS_TEXT[task.status] || task.status;
                        notificationContent += `- 状态从 ${oldStatusText} 更新为 ${newStatusText}\n`;
                        hasChanges = true;
                    }
                    
                    // 比较负责人变更
                    if (oldTask.assigneeId !== task.assigneeId) {
                        // 获取负责人名称
                        const assigneeResponse = await API.user.getUserInfo(task.assigneeId);
                        if (assigneeResponse.success) {
                            notificationContent += `- 负责人更新为 "${assigneeResponse.data.name}"\n`;
                            hasChanges = true;
                        }
                    }
                    
                    // 比较开始时间变更
                    if (oldTask.startDate !== task.startDate) {
                        notificationContent += `- 开始时间更新为 ${task.startDate}\n`;
                        hasChanges = true;
                    }
                    
                    // 比较截止时间变更
                    if (oldTask.plannedCompletionDate !== task.plannedCompletionDate) {
                        notificationContent += `- 截止时间更新为 ${task.plannedCompletionDate}\n`;
                        hasChanges = true;
                    }
                }
                
                // 如果没有具体变更描述，使用默认描述
                if (!hasChanges) {
                    notificationContent = `任务 "${task.title}" 状态已更新为 ${APP_CONFIG.TASK_STATUS_TEXT[task.status] || task.status}。`;
                }
                
                // 发送钉钉通知
                await API.notification.sendDingTalkNotification(task.assigneeId, notificationContent);
                // 创建系统内通知
                await API.notification.createSystemNotification(
                    task.assigneeId, 
                    notificationContent, 
                    'task', 
                    task.id
                );
                console.log('任务更新通知发送成功');
                 
                // 获取所有主管用户，并发送通知
                const allUsers = await API.user.getAllActiveUsers();
                if (allUsers.success) {
                    const managers = allUsers.data.filter(user => user.position === '主管');
                    for (const manager of managers) {
                        await API.notification.createSystemNotification(
                            manager.id, 
                            notificationContent, 
                            'task', 
                            task.id
                        );
                    }
                }
            } catch (notifyError) {
                console.error('发送任务更新通知失败:', notifyError);
            }
            
            // 检查任务是否到达截止时间前三天且未完成
            try {
                const task = response.data;
                if (task.status !== 'completed') {
                    const today = new Date();
                    const dueDate = new Date(task.plannedCompletionDate);
                    const diffTime = Math.abs(dueDate - today);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    if (diffDays <= 3 && diffDays >= 0) {
                        // 发送钉钉通知
                        const notificationContent = `您的任务 "${task.title}" 将在 ${diffDays} 天后截止，请及时完成。`;
                        await API.notification.sendDingTalkNotification(task.assigneeId, notificationContent);
                        console.log('任务截止提醒通知发送成功');
                    }
                }
            } catch (reminderError) {
                console.error('发送任务截止提醒失败:', reminderError);
            }
        } else {
            throw new Error(response.message || '更新任务失败');
        }
    } catch (error) {
        console.error('更新任务失败:', error);
        showNotification('更新任务失败: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function searchHistoryTasks() {
    const startDate = Utils.DOM.getElementById('historyStartDate')?.value;
    const endDate = Utils.DOM.getElementById('historyEndDate')?.value;

    if (!startDate || !endDate) {
        showNotification('请选择开始日期和结束日期', 'warning');
        return;
    }

    if (window.app) {
        window.app.loadHistoryTasks(startDate, endDate);
    }
}

function setQuickDateRange(days) {
    const endDate = new Date();
    const startDate = new Date();
    // 修复：确保包含完整的天数，需要减去 (days - 1) 天
    startDate.setDate(endDate.getDate() - days + 1);

    const startInput = Utils.DOM.getElementById('historyStartDate');
    const endInput = Utils.DOM.getElementById('historyEndDate');

    if (startInput && endInput) {
        startInput.value = Utils.Date.formatDate(startDate);
        endInput.value = Utils.Date.formatDate(endDate);
    }
}

// 甘特图日期范围选择函数
function setGanttQuickDateRange(days) {
    const endDate = new Date();
    const startDate = new Date();
    // 修复：确保包含完整的天数，需要减去 (days - 1) 天
    startDate.setDate(endDate.getDate() - days + 1);

    const startInput = Utils.DOM.getElementById('ganttStartDate');
    const endInput = Utils.DOM.getElementById('ganttEndDate');

    if (startInput && endInput) {
        startInput.value = Utils.Date.formatDate(startDate);
        endInput.value = Utils.Date.formatDate(endDate);
    }
    
    // 更新按钮样式
    const ganttDateButtons = document.querySelectorAll('.quick-filters button');
    ganttDateButtons.forEach(btn => {
        btn.className = 'btn btn-sm';
    });
    
    // 将当前点击的按钮设置为蓝色
    const currentButton = Array.from(ganttDateButtons).find(btn => {
        const onclick = btn.getAttribute('onclick') || '';
        return onclick.includes(`setGanttQuickDateRange(${days})`);
    });
    
    if (currentButton) {
        currentButton.className = 'btn btn-sm btn-primary';
    }
    
    // 自动调用搜索函数，更新任务列表
    searchGanttTasks();
}

function searchGanttTasks() {
    const ganttStartInput = Utils.DOM.getElementById('ganttStartDate');
    const ganttEndInput = Utils.DOM.getElementById('ganttEndDate');
    const listStartInput = Utils.DOM.getElementById('listStartDate');
    const listEndInput = Utils.DOM.getElementById('listEndDate');

    const startDate = ganttStartInput?.value;
    const endDate = ganttEndInput?.value;

    if (!startDate || !endDate) {
        showNotification('请选择开始日期和结束日期', 'warning');
        return;
    }

    // 同步甘特图日期到列表日期选择器
    if (listStartInput && listEndInput) {
        listStartInput.value = startDate;
        listEndInput.value = endDate;
    }

    if (window.app) {
        window.app.loadTasksInDateRange(startDate, endDate);
    }
}

// 添加缺失的全局函数定义
function searchListTasks() {
    if (window.app) {
        window.app.searchListTasks();
    }
}


function setListQuickDateRange(days) {
    if (window.app) {
        window.app.setListQuickDateRange(days);
    }
    
    // 更新按钮样式
    const listDateButtons = document.querySelectorAll('.quick-filters button');
    listDateButtons.forEach(btn => {
        btn.className = 'btn btn-sm';
    });
    
    // 将当前点击的按钮设置为蓝色
    const currentButton = Array.from(listDateButtons).find(btn => {
        const onclick = btn.getAttribute('onclick') || '';
        return onclick.includes(`setListQuickDateRange(${days})`);
    });
    
    if (currentButton) {
        currentButton.className = 'btn btn-sm btn-primary';
    }
}

function navigateListWeek(offset) {
    if (window.app) {
        window.app.navigateListWeek(offset);
    }
}

function setActiveNavLink(linkText) {
    // 移除所有导航链接的active类
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    // 给对应导航链接添加active类
    const links = document.querySelectorAll('.nav-link');
    for (let link of links) {
        if (link.textContent.trim().includes(linkText)) {
            link.classList.add('active');
            break;
        }
    }
}

// 显式挂载到全局，避免某些运行环境作用域导致的未定义
window.searchGanttTasks = searchGanttTasks;
window.searchListTasks = searchListTasks;
window.setListQuickDateRange = setListQuickDateRange;
window.navigateListWeek = navigateListWeek;
window.exportHistoryTasksToExcel = function() {
    if (window.app) {
        window.app.exportHistoryTasksToExcel();
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TaskManagementApp();
});

console.log('主应用逻辑加载完成');
