/**
 * 甘特图组件
 * 实现任务时间线可视化
 */

class GanttChart {
    quanjuwide=0;
    constructor(container, options = {}) {
        console.log('🔧 GanttChart 构造函数被调用', { container, options });
        this.container = container;
        this.options = {
            dayWidth: 60,
            rowHeight: 48,
            barHeight: 24,
            minBarWidth: 40,
            ...options
        };
        this.tasks = [];
        this.dateRange = {};
        this.init();
    }

    /**
     * 初始化甘特图
     */
    init() {
        console.log('🔧 GanttChart 初始化开始');
        this.container.innerHTML = '';
        this.createStructure();
        console.log('✅ GanttChart 初始化完成');
    }

    /**
     * 创建甘特图结构
     */
    createStructure() {
        console.log('🔧 开始创建甘特图结构');
        // 检查容器是否存在
        if (!this.container) {
            console.error('❌ 甘特图容器不存在');
            return;
        }

        // 重新创建完整的甘特图结构，确保所有元素都存在
        this.container.innerHTML = `
            <!-- 固定左侧任务名称列 -->
            <div class="gantt-fixed-column">
                <div class="gantt-fixed-header">任务名称</div>
                <div class="gantt-fixed-task-list" id="ganttTaskNamesList">
                    <!-- 任务名称列表将通过JavaScript动态生成 -->
                </div>
            </div>

            <!-- 可滚动的甘特图内容区 -->
            <div class="gantt-scrollable-area">
                <div class="gantt-header">
                    <div class="gantt-timeline-header" id="ganttTimelineHeader">
                        <!-- 日期头部将通过JavaScript动态生成 -->
                    </div>
                </div>
                <div class="gantt-body" id="ganttBody">
                    <!-- 甘特图内容将通过JavaScript动态生成 -->
                </div>
            </div>
        `;

        // 验证元素是否创建成功
        const timelineHeader = Utils.DOM.getElementById('ganttTimelineHeader');
        const body = Utils.DOM.getElementById('ganttBody');
        const taskNamesList = Utils.DOM.getElementById('ganttTaskNamesList');

        console.log('🎯 验证甘特图元素创建:');
        console.log('🎯 timelineHeader:', timelineHeader);
        console.log('🎯 body:', body);
        console.log('🎯 taskNamesList:', taskNamesList);

        if (!timelineHeader || !body || !taskNamesList) {
            console.error('❌ 甘特图元素创建失败');
            return;
        }

        console.log('✅ 甘特图结构创建完成');
    }

    /**
     * 设置任务数据
     */
    setTasks(tasks, dateRange = null) {
        console.log('🎯 GanttChart.setTasks() 被调用，任务数量:', tasks ? tasks.length : 0);
        console.log('🎯 传入的日期范围:', dateRange);
        this.tasks = tasks || [];
        console.log('🎯 设置的任务数据:', this.tasks.map(t => ({id: t.id, title: t.title})));

        // 如果传入了日期范围，直接使用；否则计算日期范围
        if (dateRange && dateRange.start && dateRange.end) {
            this.dateRange = dateRange;
            console.log('🎯 使用传入的日期范围:', this.dateRange);
        } else {
            this.calculateDateRange();
        }

        this.render();
    }

    /**
     * 计算日期范围
     */
    calculateDateRange() {
        console.log('🎯 calculateDateRange() 设定当周(周一-周日)范围...');
        const today = new Date();
        const day = today.getDay() || 7;
        const monday = new Date(today);
        monday.setDate(today.getDate() - day + 1);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        this.dateRange = {
            start: Utils.Date.formatDate(monday),
            end: Utils.Date.formatDate(sunday)
        };
        console.log('🎯 当周日期范围:', this.dateRange);
    }

    /**
     * 渲染甘特图
     */
    render() {
        console.log('🎯 GanttChart.render() 开始渲染...');
        console.log('🎯 日期范围:', this.dateRange);
        console.log('🎯 任务数量:', this.tasks.length);

        // 预先生成日期范围，避免重复计算
        this.dateRangeArray = this.generateDateRange();
        console.log('🎯 预生成日期数组，长度:', this.dateRangeArray.length);

        this.renderTimelineHeader();
        this.renderTasks();
        this.setupScrollSync(); // 设置滚动同步
        console.log('✅ GanttChart.render() 渲染完成');
    }

    /**
     * 渲染时间线头部
     */
    renderTimelineHeader() {
        console.log('🎯 renderTimelineHeader() 开始...');
        const header = Utils.DOM.getElementById('ganttTimelineHeader');
        console.log('🎯 时间线头部元素:', header);

        if (!header) {
            console.error('❌ 找不到时间线头部元素 #ganttTimelineHeader');
            return;
        }

        const dates = this.dateRangeArray || this.generateDateRange();
        console.log('🎯 使用的日期范围:', dates.length, '天');
        header.innerHTML = '';

        // 计算总宽度 - 精确匹配日期数量
        const totalWidth = dates.length * this.options.dayWidth;

        // 先设置全局宽度
        this.quanjuwide = totalWidth;
        console.log('🎯 设置全局宽度:', this.quanjuwide, '= ', dates.length, '天 × ', this.options.dayWidth, 'px/天');

        // 使用全局宽度设置头部
        header.style.width = `${this.quanjuwide}px`;
        header.style.minWidth = `${this.quanjuwide}px`;
        header.style.maxWidth = `${this.quanjuwide}px`;

        dates.forEach(date => {
            const dateObj = new Date(date);
            const dayNumber = dateObj.getDate();
            const monthNumber = dateObj.getMonth() + 1; // getMonth() 返回 0-11
            const weekday = Utils.Date.getWeekday(date).substr(1);

            const dayElement = Utils.DOM.createElement('div', {
                className: `gantt-day-header ${this.getDayClasses(date)}`,
                innerHTML: `
                    <div class="day-info">
                        <div class="day-month">${monthNumber}月</div>
                        <div class="day-number">${dayNumber}</div>
                        <div class="day-name">${weekday}</div>
                    </div>
                `
            });

            dayElement.style.minWidth = `${this.options.dayWidth}px`;
            dayElement.style.width = `${this.options.dayWidth}px`;
            header.appendChild(dayElement);
        });
        console.log('✅ 时间线头部渲染完成，总宽度:', totalWidth);
        console.log('🎯 实际渲染的日期数量:', dates.length);
        console.log('🎯 头部子元素数量:', header.children.length);
        console.log('🎯 头部最终宽度:', header.style.width);
    }

    /**
     * 渲染任务
     */
    renderTasks() {
        console.log('🎯 renderTasks() 开始...');
        const body = Utils.DOM.getElementById('ganttBody');
        const taskNamesList = Utils.DOM.getElementById('ganttTaskNamesList');
        console.log('🎯 甘特图主体元素:', body);
        console.log('🎯 任务名称列表元素:', taskNamesList);

        if (!body || !taskNamesList) {
            console.error('❌ 找不到甘特图必要元素');
            return;
        }

        body.innerHTML = '';
        taskNamesList.innerHTML = '';

        console.log('🎯 开始渲染任务，任务数量:', this.tasks.length);
        console.log('🎯 任务数据详情:', this.tasks);

        this.tasks.forEach((task, index) => {
            console.log(`🎯 渲染任务 ${index + 1}:`, task.title);

            // 创建固定列中的任务名称项
            const taskNameItem = this.createTaskNameItem(task);
            taskNamesList.appendChild(taskNameItem);

            // 创建时间线中的任务行
            const timelineRow = this.createTaskTimelineRow(task);
            body.appendChild(timelineRow);
        });

        // 如果没有任务，显示空状态
        if (this.tasks.length === 0) {
            console.log('🎯 显示空状态');
            // 左侧显示完整的空状态信息
            taskNamesList.innerHTML = `
                <div class="gantt-empty-state gantt-empty-main">
                    <div class="empty-text">暂无任务</div>
                    <div class="empty-description" style="">
                        点击"新建本周任务"开始创建
                    </div>
                </div>
            `;
            // 右侧甘特图区域完全空白
            body.innerHTML = '';
        }
        // 设置主体宽度与头部一致 - 使用全局宽度变量确保一致性

        // 使用与头部完全一致的宽度
        body.style.width = `${this.quanjuwide}px`;
        body.style.minWidth = `${this.quanjuwide}px`;
        body.style.maxWidth = `${this.quanjuwide}px`;

        // 确保滚动容器也有正确的内容宽度
        const scrollableArea = Utils.DOM.querySelector('.gantt-scrollable-area');
        if (scrollableArea) {
            // 设置滚动容器的内容宽度，让它知道需要滚动多少
            const ganttHeader = scrollableArea.querySelector('.gantt-header');
            if (ganttHeader) {
                ganttHeader.style.width = `${this.quanjuwide}px`;
                ganttHeader.style.minWidth = `${this.quanjuwide}px`;
            }
        }

        console.log('🎯 主体宽度设置为:', this.quanjuwide, 'px (与头部一致)');

        console.log('✅ 任务渲染完成，实际渲染的行数:', body.children.length);
        console.log('✅ 主体宽度设置为:', body.style.width);

        // 调试：检查任务名称列表的状态
        console.log('🔍 任务名称列表调试:', {
            taskNamesList: taskNamesList,
            childrenCount: taskNamesList.children.length,
            innerHTML: taskNamesList.innerHTML.substring(0, 200) + '...',
            offsetHeight: taskNamesList.offsetHeight,
            scrollHeight: taskNamesList.scrollHeight,
            style: {
                display: taskNamesList.style.display,
                visibility: taskNamesList.style.visibility,
                height: taskNamesList.style.height,
                overflow: taskNamesList.style.overflow
            }
        });

        // 不再强制设置内容高度，让CSS控制容器高度
        console.log('🔧 使用CSS控制容器高度，内容高度自然增长');
    }

    /**
     * 设置滚动同步
     */
    setupScrollSync() {
        console.log('🎯 设置滚动同步...');

        const header = Utils.DOM.getElementById('ganttTimelineHeader');
        const scrollableArea = Utils.DOM.querySelector('.gantt-scrollable-area');
        const taskNamesList = Utils.DOM.getElementById('ganttTaskNamesList');
        const body = Utils.DOM.getElementById('ganttBody');

        console.log('🎯 头部元素:', header);
        console.log('🎯 可滚动区域:', scrollableArea);
        console.log('🎯 任务名称列表:', taskNamesList);
        console.log('🎯 主体元素:', body);

        if (!header || !scrollableArea || !taskNamesList || !body) {
            console.error('❌ 找不到必要元素，无法设置滚动同步');
            return;
        }

        // 暂时禁用滑条范围设置，恢复基本功能
        console.log('🎯 滑条范围设置已禁用，quanjuwide:', this.quanjuwide);
        // this.createPerfectScrollRange(scrollableArea, header, body);

        // 移除之前的事件监听器（如果有的话）
        if (this.scrollSyncHandler) {
            scrollableArea.removeEventListener('scroll', this.scrollSyncHandler);
        }
        if (this.verticalScrollSyncHandler) {
            body.removeEventListener('scroll', this.verticalScrollSyncHandler);
        }

        // 水平滚动同步处理函数 - 自然滚动版本
        this.scrollSyncHandler = (event) => {
            const scrollLeft = scrollableArea.scrollLeft;
            console.log('🔄 水平滚动:', scrollLeft);

            // 头部和主体现在都在同一个滚动容器中，会自然同步
            // 不需要手动设置transform
        };

        // 滚动同步现在直接在事件绑定中处理

        // 绑定事件监听器
        console.log('🔧 绑定滚动事件监听器...');
        console.log('📋 元素检查:', {
            scrollableArea: !!scrollableArea,
            body: !!body,
            taskNamesList: !!taskNamesList,
            bodyCanScroll: body.scrollHeight > body.clientHeight,
            taskNamesCanScroll: taskNamesList.scrollHeight > taskNamesList.clientHeight
        });

        // 直接绑定滚动事件，使用内联函数确保作用域正确
        console.log('🔧 直接绑定滚动事件...');

        // 任务列表滚动时同步甘特图主体
        taskNamesList.onscroll = function() {
            console.log('🔄 任务列表滚动:', taskNamesList.scrollTop);
            body.scrollTop = taskNamesList.scrollTop;
        };

        // 甘特图主体滚动时同步任务列表
        body.onscroll = function() {
            console.log('🔄 甘特图主体滚动:', body.scrollTop);
            taskNamesList.scrollTop = body.scrollTop;
        };

        // 水平滚动同步
        scrollableArea.addEventListener('scroll', this.scrollSyncHandler);

        // 测试事件绑定
        console.log('🧪 测试滚动事件绑定...');
        const testScroll = () => {
            console.log('📊 当前滚动状态:', {
                bodyScrollTop: body.scrollTop,
                bodyScrollHeight: body.scrollHeight,
                bodyClientHeight: body.clientHeight,
                taskNamesScrollTop: taskNamesList.scrollTop,
                taskNamesScrollHeight: taskNamesList.scrollHeight,
                taskNamesClientHeight: taskNamesList.clientHeight
            });
        };

        // 立即测试一次
        testScroll();

        console.log('✅ 滚动同步设置完成');
    }

    /**
     * 创建任务行
     */
    createTaskRow(task) {
        console.log('🎯 createTaskRow() 为任务创建行:', task.title);

        const row = Utils.DOM.createElement('div', {
            className: 'gantt-row'
        });

        // 任务名称列
        const truncatedTitle = Utils.String.truncate(task.title, 20);
        console.log('🎯 创建任务名称单元格:', {
            原标题: task.title,
            截断后标题: truncatedTitle
        });

        const nameCell = Utils.DOM.createElement('div', {
            className: 'gantt-task-name'
        });

        // 直接设置文本内容和强制样式
        nameCell.textContent = truncatedTitle;
        nameCell.style.color = '#333333';
        nameCell.style.fontSize = '14px';
        nameCell.style.fontWeight = '500';

        console.log('🎯 任务名称单元格创建完成:', nameCell);
        console.log('🎯 任务名称单元格文本内容:', nameCell.textContent);

        // 时间线列
        const timelineCell = Utils.DOM.createElement('div', {
            className: 'gantt-timeline'
        });

        // 设置时间线宽度与头部一致
        const dates = this.generateDateRange();
        const totalWidth = dates.length * this.options.dayWidth;
        timelineCell.style.minWidth = `${totalWidth}px`;
        timelineCell.style.width = `${totalWidth}px`;

        // 创建任务条
        const taskBar = this.createTaskBar(task);
        timelineCell.appendChild(taskBar);

        row.appendChild(nameCell);
        row.appendChild(timelineCell);

        console.log('✅ 任务行创建完成:', row);
        return row;
    }

    /**
     * 创建固定列中的任务名称项
     */
    createTaskNameItem(task) {
        console.log('🎯 createTaskNameItem() 开始，任务:', task.title);

        const item = document.createElement('div');
        item.className = 'gantt-fixed-task-item';
        item.textContent = task.title || '无标题';

        console.log('🔍 任务名称项详情:', {
            title: task.title,
            textContent: item.textContent,
            className: item.className
        });

        // 添加点击事件
        Utils.DOM.addEventListener(item, 'click', () => {
            this.onTaskClick(task);
        });

        console.log('✅ 任务名称项创建完成:', task.title);
        return item;
    }

    /**
     * 创建时间线中的任务行
     */
    createTaskTimelineRow(task) {
        console.log('🎯 createTaskTimelineRow() 开始，任务:', task.title);

        const row = Utils.DOM.createElement('div', {
            className: 'gantt-timeline-row'
        });

        // 设置行样式
        row.style.position = 'relative';
        row.style.minHeight = '48px';
        row.style.borderBottom = '1px solid var(--border-color)';
        row.style.display = 'flex';
        row.style.alignItems = 'center';

        // 设置时间线宽度与头部一致
        const dates = this.dateRangeArray || this.generateDateRange();
        const totalWidth = dates.length * this.options.dayWidth;
        row.style.width = `${totalWidth}px`;
        row.style.minWidth = `${totalWidth}px`;
        row.style.maxWidth = `${totalWidth}px`;

        // 创建任务条
        const bar = this.createTaskBar(task);
        if (bar) {
            row.appendChild(bar);
        }

        console.log('✅ 时间线任务行创建完成:', task.title);
        return row;
    }

    /**
     * 创建任务条
     */
    createTaskBar(task) {
        console.log('🎯 createTaskBar() 为任务创建任务条:', task.title);

        const dates = this.dateRangeArray || this.generateDateRange();
        console.log('🎯 使用日期数组长度:', dates.length);

        // 使用正确的日期字段
        const startDate = task.startDate;
        const endDate = task.plannedCompletionDate;

        console.log('🎯 任务日期:', { startDate, endDate });

        const startIndex = dates.indexOf(startDate);
        const endIndex = dates.indexOf(endDate);

        console.log('🎯 日期索引:', { startIndex, endIndex });

        // 修改: 即使任务结束时间不在本周，也要绘制到本周结束
        if (startIndex === -1 && endIndex === -1) {
            // 任务完全不在当前显示的时间范围内
            console.log('⚠️ 任务完全不在当前时间范围内:', task.title);
            const taskStartDate = new Date(startDate);
            const taskEndDate = new Date(endDate);
            const rangeStartDate = new Date(this.dateRange.start);
            const rangeEndDate = new Date(this.dateRange.end);
            
            // 如果任务时间与当前显示的时间范围没有重叠，则不显示任务条
            if (taskEndDate < rangeStartDate || taskStartDate > rangeEndDate) {
                console.log('⚠️ 任务与当前时间范围无重叠，不显示任务条:', task.title);
                return Utils.DOM.createElement('div');
            }
        }

        // 计算任务在本周的实际显示范围
        let displayStartIndex, displayEndIndex;
        
        if (startIndex === -1) {
            // 任务开始时间在当前显示范围之前
            displayStartIndex = 0;
            console.log('ℹ️ 任务开始时间在当前范围之前，从第一天开始绘制:', task.title);
        } else {
            displayStartIndex = startIndex;
        }
        
        if (endIndex === -1) {
            // 任务结束时间不在本周范围内
            const taskEndDate = new Date(endDate);
            const weekEndDate = new Date(this.dateRange.end);
            const taskStartDate = new Date(startDate);
            const weekStartDate = new Date(this.dateRange.start);
            
            if (taskEndDate > weekEndDate) {
                // 任务结束时间在本周之后，绘制到本周结束
                displayEndIndex = dates.length - 1;
                console.log('ℹ️ 任务延续到本周之后，将绘制到本周结束:', task.title);
            } else if(taskStartDate < weekStartDate) {
                // 任务开始时间在本周之前，结束时间也在本周之前，不绘制
                console.log('⚠️ 任务时间在本周之前，不绘制任务条:', task.title);
                return Utils.DOM.createElement('div');
            } else {
                displayEndIndex = endIndex;
            }
        } else {
            // 任务结束时间在本周范围内
            displayEndIndex = endIndex;
        }

        const duration = displayEndIndex - displayStartIndex + 1;
        const width = Math.max(duration * this.options.dayWidth, this.options.minBarWidth);
        const left = displayStartIndex * this.options.dayWidth;

        console.log('🎯 任务条样式:', { duration, width, left });

        const bar = Utils.DOM.createElement('div', {
            className: `gantt-bar`,
            innerHTML: `
                <div class=\"gantt-bar-fill status-${task.status}\"></div>
                <span class=\"bar-text\">${task.progress || 0}%</span>
            `
        });

        bar.style.left = `${left}px`;
        bar.style.width = `${width}px`;
        bar.style.height = `${this.options.barHeight}px`;

        // 修改: 如果任务延续到本周之后，不使用圆角
        const fill = bar.querySelector('.gantt-bar-fill');
        const percent = Math.max(0, Math.min(100, Number(task.progress) || 0));
        fill.style.width = `${percent}%`;
        
        // 如果任务开始时间在本周之前，左端不使用圆角
        if (startIndex === -1) {
            fill.style.borderTopLeftRadius = '0';
            fill.style.borderBottomLeftRadius = '0';
            console.log('ℹ️ 任务从本周之前开始，左端不使用圆角:', task.title);
        }
        
        // 如果任务结束时间超出本周范围，右端不使用圆角
        if ((endIndex === -1 && new Date(endDate) > new Date(this.dateRange.end)) || 
            (startIndex === -1 && new Date(startDate) < new Date(this.dateRange.start) && endIndex === -1)) {
            fill.style.borderTopRightRadius = '0';
            fill.style.borderBottomRightRadius = '0';
            console.log('ℹ️ 任务延续到本周之后，右端不使用圆角:', task.title);
        }

        // 添加点击事件
        Utils.DOM.addEventListener(bar, 'click', () => {
            if (typeof window.editTaskWithUpdate === 'function') {
                window.editTaskWithUpdate(task.id);
            } else {
                this.onTaskClick(task);
            }
        });

        // 添加悬停提示，包含优先级信息
        let priorityText = '';
        switch(task.priority) {
            case 'low':
                priorityText = '优先级：低';
                break;
            case 'medium':
                priorityText = '优先级：中';
                break;
            case 'high':
                priorityText = '优先级：高';
                break;
            case 'urgent':
                priorityText = '优先级：紧急';
                break;
            default:
                priorityText = '优先级：未设置';
        }

        bar.title = `${task.title}\n开始: ${task.startDate}\n结束: ${task.plannedCompletionDate}\n进度: ${task.progress || 0}%\n${priorityText}`;

        return bar;
    }

    /**
     * 创建完美的滑条范围 - 终极解决方案
     */
    createPerfectScrollRange(scrollableArea, header, body) {
        console.log(' 启动终极滑条解决方案...');

        // 方案：创建一个精确的滚动控制器，完全接管滚动行为

        // 第一步：计算每个日期列的精确宽度
        const dates = this.dateRangeArray || this.generateDateRange();
        const dayWidth = this.options.dayWidth;
        const exactContentWidth = dates.length * dayWidth;

        console.log('📐 精确计算:', {
            日期数量: dates.length,
            每日宽度: dayWidth,
            精确内容宽度: exactContentWidth
        });

        // 第二步：移除现有的滚动控制，重新创建
        const existingController = scrollableArea.querySelector('.perfect-scroll-controller');
        if (existingController) {
            existingController.remove();
        }

        // 第三步：创建精确的滚动控制器
        const perfectController = document.createElement('div');
        perfectController.className = 'perfect-scroll-controller';
        perfectController.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: ${exactContentWidth}px;
            height: 1px;
            pointer-events: none;
            background: transparent;
            z-index: -1;
        `;

        // 第四步：插入控制器到滚动区域
        scrollableArea.appendChild(perfectController);

        // 第五步：设置所有内容容器为精确宽度
        const containers = [
            scrollableArea.querySelector('.gantt-header'),
            scrollableArea.querySelector('#ganttBody'),
            scrollableArea.querySelector('#ganttTimelineHeader')
        ].filter(el => el);

        containers.forEach(container => {
            container.style.width = `${exactContentWidth}px`;
            container.style.minWidth = `${exactContentWidth}px`;
            container.style.maxWidth = `${exactContentWidth}px`;
        });

        // 第六步：强制重新计算滚动
        scrollableArea.style.overflowX = 'hidden';

        setTimeout(() => {
            scrollableArea.style.overflowX = 'auto';

            // 验证结果
            const finalScrollWidth = scrollableArea.scrollWidth;
            const clientWidth = scrollableArea.clientWidth;
            const maxScroll = finalScrollWidth - clientWidth;

            console.log('🎯 终极方案结果:', {
                设置的精确宽度: exactContentWidth,
                实际滚动宽度: finalScrollWidth,
                可视宽度: clientWidth,
                最大滚动距离: maxScroll,
                宽度匹配: Math.abs(finalScrollWidth - exactContentWidth) <= 2,
                控制器元素: perfectController
            });

            // 更新全局宽度
            this.quanjuwide = exactContentWidth;

        }, 100);
    }

    /**
     * 生成日期范围数组
     */
    generateDateRange() {
        console.log('🎯 generateDateRange() 开始生成日期数组...');
        console.log('🎯 this.dateRange:', this.dateRange);

        const dates = [];
        const start = new Date(this.dateRange.start);
        const end = new Date(this.dateRange.end);

        console.log('🎯 解析后的日期对象:', {
            start: start,
            end: end,
            startValid: !isNaN(start.getTime()),
            endValid: !isNaN(end.getTime())
        });

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            console.error('❌ 日期范围无效，使用默认范围');
            const today = new Date();
            const defaultStart = new Date(today);
            defaultStart.setDate(today.getDate() - 15);
            const defaultEnd = new Date(today);
            defaultEnd.setDate(today.getDate() + 30);

            for (let d = new Date(defaultStart); d <= defaultEnd; d.setDate(d.getDate() + 1)) {
                dates.push(Utils.Date.formatDate(d));
            }
        } else {
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                dates.push(Utils.Date.formatDate(d));
            }
        }

        console.log('🎯 生成的日期数组长度:', dates.length);
        console.log('🎯 第一个日期:', dates[0]);
        console.log('🎯 最后一个日期:', dates[dates.length - 1]);
        console.log('🎯 前5个日期:', dates.slice(0, 5));
        console.log('🎯 后5个日期:', dates.slice(-5));

        return dates;
    }

    /**
     * 获取日期的CSS类
     */
    getDayClasses(date) {
        const classes = [];

        if (Utils.Date.isToday(date)) {
            classes.push('today');
        }

        if (!Utils.Date.isWorkday(date)) {
            classes.push('weekend');
        }

        return classes.join(' ');
    }

    /**
     * 任务点击事件
     */
    onTaskClick(task) {
        console.log('🎯 任务被点击:', task);
        if (this.options.onTaskClick) {
            this.options.onTaskClick(task);
        }
    }

    /**
     * 设置日期范围
     */
    setDateRange(start, end) {
        console.log('🔧 设置日期范围:', { start, end });
        this.dateRange = { start, end };
        this.render();
    }

    /**
     * 刷新甘特图
     */
    refresh() {
        console.log('🔄 刷新甘特图');
        this.render();
    }

    /**
     * 销毁甘特图
     */
    destroy() {
        console.log('💣 销毁甘特图');
        this.container.innerHTML = '';
        this.tasks = [];
        this.dateRange = {};
    }
}

/**
 * 甘特图管理器
 */
class GanttManager {
    constructor() {
        console.log('🔧 GanttManager 构造函数被调用');
        this.ganttChart = null;
        this.currentFilter = 'all';
        this.currentTasks = [];
    }

    /**
     * 初始化甘特图
     */
    init() {
        console.log('🎯 GanttManager.init() 开始...');
        const container = Utils.DOM.querySelector('.gantt-container');
        console.log('🎯 甘特图容器:', container);

        if (!container) {
            console.error('❌ 找不到甘特图容器 .gantt-container');
            return;
        }

        try {
            this.ganttChart = new GanttChart(container, {
                onTaskClick: (task) => {
                    this.handleTaskClick(task);
                }
            });
            console.log('✅ GanttChart 实例创建成功');

            // 立即加载任务数据进行测试
            console.log('🎯 立即加载任务数据进行测试...');
            this.loadTasks();
        } catch (error) {
            console.error('❌ GanttChart 创建失败:', error);
        }
    }

    /**
     * 加载任务数据
     */
    async loadTasks() {
        console.log('📥 开始加载任务数据...');
        try {
            showLoading('加载任务数据...');
            const response = await API.task.getCurrentWeekTasks();

            if (response.success) {
                // 获取当前用户信息
                const currentUser = window.currentUser || {};
                console.log('🔧 当前用户职位:', currentUser.position);
                
                // 根据用户职位应用任务过滤
                if (response.data && currentUser.position && currentUser.position !== '主管') {
                    // 普通员工只能看到自己负责的任务
                    this.currentTasks = response.data.filter(task => task.assigneeId === currentUser.id);
                    console.log('🔍 普通员工视图 - 过滤后任务数量:', this.currentTasks.length);
                } else {
                    // 主管可以看到所有任务
                    this.currentTasks = response.data || [];
                    console.log('🔍 主管视图 - 任务数量:', this.currentTasks.length);
                }
                
                this.updateTaskCount();
                this.applyFilter();
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error('加载任务失败:', error);
            showNotification('加载任务失败: ' + error.message, 'error');

            // 添加测试数据以验证固定列功能
            console.log('🎯 使用测试数据验证固定列功能...');
            // 获取当前用户信息
            const currentUser = window.currentUser || {};
            
            let testTasks = [
                {
                    id: 1,
                    title: '完成季度报告初稿',
                    startDate: '2025-05-06',
                    plannedCompletionDate: '2025-05-09',
                    status: 'in-progress',
                    progress: 50,
                    assigneeId: currentUser.id || 1
                },
                {
                    id: 2,
                    title: '新功能模块开发与测试',
                    startDate: '2025-05-07',
                    plannedCompletionDate: '2025-05-11',
                    status: 'not-started',
                    progress: 0,
                    assigneeId: currentUser.position === '主管' ? 2 : currentUser.id || 1
                },
                {
                    id: 3,
                    title: '客户需求调研与分析',
                    startDate: '2025-05-05',
                    plannedCompletionDate: '2025-05-08',
                    status: 'completed',
                    progress: 100,
                    assigneeId: currentUser.position === '主管' ? 3 : currentUser.id || 1
                }
            ];
            
            // 根据用户职位应用任务过滤
            if (currentUser.position && currentUser.position !== '主管') {
                testTasks = testTasks.filter(task => task.assigneeId === currentUser.id);
            }
            
            this.currentTasks = testTasks;
            this.updateTaskCount();
            this.applyFilter();
        } finally {
            hideLoading();
        }
    }

    /**
     * 应用筛选
     */
    applyFilter() {
        console.log('🔍 应用筛选器:', this.currentFilter);
        let filteredTasks = this.currentTasks;

        // 根据筛选条件过滤任务
        switch (this.currentFilter) {
            case 'in-progress':
                filteredTasks = this.currentTasks.filter(task => task.status === 'in-progress');
                break;
            case 'completed':
                filteredTasks = this.currentTasks.filter(task => task.status === 'completed');
                break;
            case 'not-normal':
                filteredTasks = this.currentTasks.filter(task => task.status !== 'not-normal');
                break;
            case 'priority-high':
                filteredTasks = this.currentTasks.filter(task => task.priority === 'high');
                break;
            case 'priority-medium':
                filteredTasks = this.currentTasks.filter(task => task.priority === 'medium');
                break;
            case 'priority-low':
                filteredTasks = this.currentTasks.filter(task => task.priority === 'low');
                break;
            case 'priority-urgent':
                filteredTasks = this.currentTasks.filter(task => task.priority === 'urgent');
                break;
            default:
                filteredTasks = this.currentTasks;
        }

         // 如果有选定的时间范围，进一步筛选与时间范围有重叠的任务
           if (this.dateRange && this.dateRange.start && this.dateRange.end) {
               const rangeStart = new Date(this.dateRange.start);
               const rangeEnd = new Date(this.dateRange.end);

               filteredTasks = filteredTasks.filter(task => {
                   // 获取任务的开始和结束时间
                   const taskStart = new Date(task.startDate);
                   const taskEnd = new Date(task.plannedCompletionDate);

                   // 检查任务时间范围是否与选定时间范围有重叠
                   // 重叠条件: 任务开始时间 <= 选定结束时间 且 任务结束时间 >= 选定开始时间
                   return taskStart <= rangeEnd && taskEnd >= rangeStart;
               });
           }

           console.log('📊 筛选后的任务数量:', filteredTasks.length);
           if (this.ganttChart) {
               this.ganttChart.setTasks(filteredTasks, this.dateRange);
           }

           // 同步更新列表视图
           this.updateListView(filteredTasks);

           // 更新任务计数
           this.updateTaskCount();
           // 同时更新列表视图的任务计数
           if (window.app && typeof window.app.updateListTaskCount === 'function') {
               window.app.updateListTaskCount(filteredTasks.length);
           }
       }

    /**
     * 更新列表视图
     */
    updateListView(filteredTasks) {
        // 获取当前页面的列表视图
        const currentPage = window.app ? window.app.currentPage : 'pageCurrentWeek';
        
        if (currentPage === 'pageCurrentWeek') {
            // 更新主页面的任务列表
            const tbody = Utils.DOM.getElementById('taskTableBody');
            if (tbody && window.app) {
                // 保存过滤后的任务到app实例中
                window.app.tasks = filteredTasks;
                // 重新渲染任务列表
                window.app.renderTaskList();
            }
        }
    }

    /**
     * 设置任务数据
     */
    setTasks(tasks, dateRange = null) {
        console.log('🔧 设置任务数据:', { tasks: tasks?.length, dateRange });
        this.dateRange = dateRange;
        
        // 获取当前用户信息
        const currentUser = window.currentUser || {};
        console.log('🔧 当前用户职位:', currentUser.position);
        
        // 根据用户职位应用任务过滤
        if (tasks && currentUser.position && currentUser.position !== '主管') {
            // 普通员工只能看到自己负责的任务
            this.currentTasks = tasks.filter(task => task.assigneeId === currentUser.id);
            console.log('🔍 普通员工视图 - 过滤后任务数量:', this.currentTasks.length);
        } else {
            // 主管可以看到所有任务
            this.currentTasks = tasks || [];
            console.log('🔍 主管视图 - 任务数量:', this.currentTasks.length);
        }
        
        this.updateTaskCount();
        this.applyFilter();
    }

    /**
     * 设置筛选条件
     */
    setFilter(filter) {
        console.log('🔧 设置筛选条件:', filter);
        this.currentFilter = filter;
        this.applyFilter();
    }

    /**
     * 更新任务数量显示
     */
    updateTaskCount() {
        console.log('🔢 更新任务计数:', this.currentTasks.length);
        const countElement = Utils.DOM.getElementById('taskCount');
        if (countElement) {
            countElement.textContent = this.currentTasks.length;
        }
        
        // 同时更新列表视图的任务计数
        if (window.app && typeof window.app.updateListTaskCount === 'function') {
            window.app.updateListTaskCount(this.currentTasks.length);
        }
    }

    /**
     * 处理任务点击
     */
    handleTaskClick(task) {
        console.log('🎯 处理任务点击:', task);
        // 显示任务详情或跳转到编辑页面
        if (window.app && window.app.showTaskDetail) {
            window.app.showTaskDetail(task);
        }
    }

    /**
     * 导航到指定周
     */
    navigateWeek(offset) {
        // 实现周导航逻辑
        console.log('🧭 导航到周:', offset);
        
        // 获取当前甘特图日期范围
        if (this.dateRange && this.dateRange.start && this.dateRange.end) {
            const startDate = new Date(this.dateRange.start);
            const endDate = new Date(this.dateRange.end);
            
            // 移动指定周数
            startDate.setDate(startDate.getDate() + (offset * 7));
            endDate.setDate(endDate.getDate() + (offset * 7));
            
            // 更新日期范围
            this.dateRange = {
                start: Utils.Date.formatDate(startDate),
                end: Utils.Date.formatDate(endDate)
            };
            
            // 更新日期选择器
            const ganttStartInput = Utils.DOM.getElementById('ganttStartDate');
            const ganttEndInput = Utils.DOM.getElementById('ganttEndDate');
            const listStartInput = Utils.DOM.getElementById('listStartDate');
            const listEndInput = Utils.DOM.getElementById('listEndDate');
            
            if (ganttStartInput) ganttStartInput.value = this.dateRange.start;
            if (ganttEndInput) ganttEndInput.value = this.dateRange.end;
            if (listStartInput) listStartInput.value = this.dateRange.start;
            if (listEndInput) listEndInput.value = this.dateRange.end;
            
            // 重新应用筛选器以更新任务显示
            this.applyFilter();
        }
    }

    /**
     * 刷新甘特图
     */
    refresh() {
        console.log('🔄 刷新甘特图管理器');
        this.loadTasks();
    }
}

// 导出到全局
window.GanttChart = GanttChart;
window.GanttManager = GanttManager;

console.log('甘特图组件加载完成');