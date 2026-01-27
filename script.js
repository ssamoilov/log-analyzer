class LogAnalyzer {
    constructor() {
        this.logs = [];
        this.isPaused = false;
        this.logCounters = {
            ERROR: 0,
            WARN: 0,
            INFO: 0,
            DEBUG: 0
        };
        
        this.currentScenario = null;
        this.scenarioInterval = null;
        this.lastLogTime = null;
        
        this.initElements();
        this.bindEvents();
        this.startUptimeCounter();
        this.startMetricsUpdate();
        this.addInitialLogs();
    }
    
    initElements() {
        this.logOutput = document.getElementById('logOutput');
        this.pauseBtn = document.getElementById('pauseLogs');
        this.clearBtn = document.getElementById('clearLogs');
        this.exportBtn = document.getElementById('exportLogs');
        this.autoScrollCheckbox = document.getElementById('autoScroll');
        this.logDetails = document.getElementById('logDetails');
        this.closeDetailsBtn = document.getElementById('closeDetails');
        
        // Elements for details panel
        this.detailTimestamp = document.getElementById('detailTimestamp');
        this.detailLevel = document.getElementById('detailLevel');
        this.detailService = document.getElementById('detailService');
        this.detailHost = document.getElementById('detailHost');
        this.detailMessage = document.getElementById('detailMessage');
        this.detailStackTrace = document.getElementById('detailStackTrace');
        this.detailContext = document.getElementById('detailContext');
        
        // Stats elements
        this.totalLogsElement = document.getElementById('totalLogs');
        this.errorCountElement = document.getElementById('errorCount');
        this.lastLogTimeElement = document.getElementById('lastLogTime');
        
        // Metrics elements
        this.logsPerSecElement = document.getElementById('logsPerSec');
        this.errorRateElement = document.getElementById('errorRate');
        this.latencyElement = document.getElementById('latency');
        this.memoryElement = document.getElementById('memory');
        
        // Uptime element
        this.uptimeCounter = document.getElementById('uptimeCounter');
        
        // Service filter
        this.serviceFilter = document.querySelector('.service-filter');
    }
    
    bindEvents() {
        // Control buttons
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.clearBtn.addEventListener('click', () => this.clearLogs());
        this.exportBtn.addEventListener('click', () => this.exportLogs());
        this.closeDetailsBtn.addEventListener('click', () => this.hideDetails());
        
        // Scenario buttons
        document.querySelectorAll('.scenario-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const scenario = e.currentTarget.dataset.scenario;
                this.startScenario(scenario);
            });
        });
        
        // Error buttons
        document.querySelectorAll('.error-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const errorType = e.currentTarget.dataset.error;
                this.injectError(errorType);
            });
        });
        
        // Filters
        document.querySelectorAll('.filter-checkbox input').forEach(cb => {
            cb.addEventListener('change', () => this.renderLogs());
        });
        
        // Service filter
        this.serviceFilter.addEventListener('change', () => this.renderLogs());
        
        // Search input
        document.querySelector('.search-input').addEventListener('input', (e) => {
            this.renderLogs();
        });
        
        // Close details on ESC key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideDetails();
            }
        });
        
        // Prevent event propagation in details panel
        this.logDetails.addEventListener('click', (e) => {
            e.stopPropagation();
        });
        
        // Close details when clicking outside
        document.addEventListener('click', () => {
            this.hideDetails();
        });
    }
    
    addInitialLogs() {
        // Добавляем начальные логи системы
        setTimeout(() => {
            this.addRealLog({
                timestamp: this.getFormattedTimestamp(),
                level: 'INFO',
                service: 'system',
                host: 'prod-host-01',
                thread: 'main',
                message: 'Starting ApplicationContext...',
                context: { phase: 'startup', pid: 12345 }
            });
            
            setTimeout(() => {
                this.addRealLog({
                    timestamp: this.getFormattedTimestamp(),
                    level: 'INFO',
                    service: 'system',
                    host: 'prod-host-01',
                    thread: 'main',
                    message: 'Started Application in 2.456 seconds (JVM running for 3.789)',
                    context: { startupTime: 2456, jvmUptime: 3789 }
                });
            }, 800);
        }, 500);
    }
    
    // === РЕАЛИСТИЧНЫЕ ЛОГИ ===
    
    addRealLog(logData) {
        if (this.isPaused) return;
        
        const log = {
            id: Date.now() + Math.random(),
            ...logData,
            raw: this.formatLogLine(logData)
        };
        
        this.logs.unshift(log);
        this.logCounters[logData.level]++;
        this.lastLogTime = new Date();
        this.updateStats();
        this.renderLogs();
        
        if (this.autoScrollCheckbox.checked) {
            this.scrollToTop();
        }
    }
    
    formatLogLine(log) {
        const level = log.level.padEnd(5);
        const timestamp = log.timestamp;
        const thread = log.thread ? `[${log.thread}]` : '';
        const service = log.service ? `[${log.service}]` : '';
        
        let line = `${timestamp} ${level} ${service} ${thread} : ${log.message}`;
        
        if (log.exception) {
            line += `\n${log.exception}`;
        }
        
        if (log.stackTrace) {
            line += `\n${log.stackTrace}`;
        }
        
        return line;
    }
    
    // === СЦЕНАРИИ ===
    
    startScenario(scenario) {
        this.stopScenario();
        this.currentScenario = scenario;
        
        // Добавляем лог о запуске сценария
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: 'INFO',
            service: 'scenario-manager',
            host: 'localhost',
            thread: 'scenario-runner',
            message: `Сценарий "${scenario}" запущен`,
            context: { scenario: scenario, timestamp: new Date().toISOString() }
        });
        
        const scenarios = {
            microservice: () => this.generateMicroserviceLogs(),
            database: () => this.generateDatabaseLogs(),
            auth: () => this.generateAuthLogs(),
            api: () => this.generateApiGatewayLogs(),
            kubernetes: () => this.generateKubernetesLogs(),
            payment: () => this.generatePaymentLogs()
        };
        
        if (scenarios[scenario]) {
            // Быстрая генерация начальных логов
            for (let i = 0; i < 3; i++) {
                setTimeout(() => scenarios[scenario].call(this), i * 300);
            }
            
            // Периодическая генерация
            this.scenarioInterval = setInterval(() => {
                scenarios[scenario].call(this);
            }, 2000);
        }
    }
    
    stopScenario() {
        if (this.scenarioInterval) {
            clearInterval(this.scenarioInterval);
            this.scenarioInterval = null;
        }
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        this.pauseBtn.innerHTML = this.isPaused 
            ? '<i class="fas fa-play"></i> Продолжить'
            : '<i class="fas fa-pause"></i> Пауза';
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: 'INFO',
            service: 'log-analyzer',
            host: 'localhost',
            message: this.isPaused ? 'Логирование приостановлено' : 'Логирование возобновлено'
        });
    }
    
    // === ГЕНЕРАЦИЯ РЕАЛИСТИЧНЫХ ЛОГОВ ===
    
    generateMicroserviceLogs() {
        const services = ['user-service', 'order-service', 'inventory-service', 'notification-service'];
        const service = services[Math.floor(Math.random() * services.length)];
        
        const logTypes = [
            {
                level: 'INFO',
                message: `Processing request: POST /api/v1/${service}/process`,
                context: { method: 'POST', endpoint: `/api/v1/${service}/process`, correlationId: this.generateCorrelationId() }
            },
            {
                level: 'DEBUG',
                message: `Cache miss for key: ${service}:user:${Math.floor(Math.random() * 1000)}`,
                context: { cache: 'redis', ttl: 300 }
            },
            {
                level: 'WARN',
                message: `Circuit breaker opened for ${service}-dependency`,
                context: { failureRate: '65%', threshold: '50%' }
            },
            {
                level: 'ERROR',
                message: `Failed to communicate with ${service}`,
                exception: 'Connection refused',
                stackTrace: 'at com.netflix.hystrix.HystrixCommand.execute(HystrixCommand.java:302)'
            }
        ];
        
        const log = logTypes[Math.floor(Math.random() * logTypes.length)];
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: log.level,
            service: service,
            host: `pod-${service.replace('-service', '')}-${Math.floor(Math.random() * 5)}`,
            thread: `http-nio-8080-exec-${Math.floor(Math.random() * 20)}`,
            message: log.message,
            exception: log.exception,
            stackTrace: log.stackTrace,
            context: log.context
        });
    }
    
    generateDatabaseLogs() {
        const queries = [
            "SELECT * FROM users WHERE id = ?",
            "UPDATE orders SET status = 'completed' WHERE id = ?",
            "INSERT INTO audit_logs (user_id, action, timestamp) VALUES (?, ?, ?)",
            "DELETE FROM sessions WHERE expired_at < NOW()"
        ];
        
        const query = queries[Math.floor(Math.random() * queries.length)];
        const duration = (Math.random() * 500 + 10).toFixed(2);
        
        const logTypes = [
            {
                level: duration > 200 ? 'WARN' : 'INFO',
                message: `Query executed in ${duration}ms: ${query}`,
                context: { 
                    query: query,
                    duration: `${duration}ms`,
                    rows: Math.floor(Math.random() * 10000)
                }
            },
            {
                level: 'ERROR',
                message: 'Database connection pool exhausted',
                exception: 'org.apache.tomcat.jdbc.pool.PoolExhaustedException',
                stackTrace: 'at org.apache.tomcat.jdbc.pool.ConnectionPool.borrowConnection(ConnectionPool.java:782)'
            },
            {
                level: 'WARN',
                message: 'Deadlock detected',
                context: { 
                    transactionIds: [Math.random().toString(36).substr(2, 8), Math.random().toString(36).substr(2, 8)],
                    tables: ['orders', 'inventory']
                }
            }
        ];
        
        const log = logTypes[Math.floor(Math.random() * logTypes.length)];
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: log.level,
            service: 'database',
            host: 'db-master-01',
            thread: 'pool-1-thread-3',
            message: log.message,
            exception: log.exception,
            stackTrace: log.stackTrace,
            context: log.context
        });
    }
    
    generateAuthLogs() {
        const authEvents = [
            {
                level: 'INFO',
                message: 'User authentication successful',
                context: { userId: `user_${Math.floor(Math.random() * 10000)}`, method: 'oauth2' }
            },
            {
                level: 'WARN',
                message: 'Multiple failed login attempts detected',
                context: { ip: `192.168.1.${Math.floor(Math.random() * 255)}`, attempts: 5 }
            },
            {
                level: 'ERROR',
                message: 'JWT token validation failed: Signature verification failed',
                exception: 'io.jsonwebtoken.SignatureException: JWT signature does not match locally computed signature',
                stackTrace: 'at io.jsonwebtoken.impl.DefaultJwtParser.parse(DefaultJwtParser.java:354)\nat com.auth.service.JwtValidator.validate(JwtValidator.java:45)'
            },
            {
                level: 'DEBUG',
                message: 'Session created successfully',
                context: { sessionId: Math.random().toString(36).substr(2, 16), ttl: 3600 }
            }
        ];
        
        const event = authEvents[Math.floor(Math.random() * authEvents.length)];
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: event.level,
            service: 'auth-service',
            host: 'auth-pod-02',
            thread: 'auth-worker-1',
            message: event.message,
            exception: event.exception,
            stackTrace: event.stackTrace,
            context: event.context
        });
    }
    
    generateApiGatewayLogs() {
        const methods = ['GET', 'POST', 'PUT', 'DELETE'];
        const endpoints = ['/api/users', '/api/orders', '/api/products', '/api/payments'];
        const statusCodes = [200, 201, 400, 404, 500];
        
        const method = methods[Math.floor(Math.random() * methods.length)];
        const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
        const status = statusCodes[Math.floor(Math.random() * statusCodes.length)];
        const latency = (Math.random() * 300 + 10).toFixed(0);
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO',
            service: 'api-gateway',
            host: 'gateway-lb-01',
            thread: 'reactor-http-nio-4',
            message: `${method} ${endpoint} ${status} ${latency}ms`,
            context: {
                clientIp: `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                correlationId: this.generateCorrelationId(),
                requestId: Math.random().toString(36).substr(2, 12)
            }
        });
    }
    
    generateKubernetesLogs() {
        const events = [
            {
                level: 'INFO',
                message: 'Successfully assigned default/user-service-58d8c7b5d-abc12 to node-worker-03',
                context: { namespace: 'default', pod: 'user-service-58d8c7b5d-abc12', node: 'node-worker-03' }
            },
            {
                level: 'WARN',
                message: 'Pod user-service-58d8c7b5d-xyz89 is not ready: Readiness probe failed',
                context: { namespace: 'default', pod: 'user-service-58d8c7b5d-xyz89', probe: 'http-get' }
            },
            {
                level: 'ERROR',
                message: 'Failed to pull image "user-service:v1.2.3": rpc error: code = Unknown',
                context: { image: 'user-service:v1.2.3', registry: 'registry.internal' }
            },
            {
                level: 'DEBUG',
                message: 'Container started successfully',
                context: { container: 'app', image: 'nginx:alpine', restartCount: 0 }
            }
        ];
        
        const event = events[Math.floor(Math.random() * events.length)];
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: event.level,
            service: 'kubelet',
            host: `node-worker-0${Math.floor(Math.random() * 5) + 1}`,
            thread: 'sync-loop',
            message: event.message,
            context: event.context
        });
    }
    
    generatePaymentLogs() {
        const paymentEvents = [
            {
                level: 'INFO',
                message: 'Payment processed successfully',
                context: { 
                    transactionId: `txn_${Math.random().toString(36).substr(2, 9)}`,
                    amount: (Math.random() * 1000).toFixed(2),
                    currency: 'USD'
                }
            },
            {
                level: 'ERROR',
                message: 'Payment gateway connection timeout',
                exception: 'java.net.ConnectException: Connection timed out',
                stackTrace: 'at java.net.PlainSocketImpl.socketConnect(Native Method)\nat com.payment.gateway.PaymentProcessor.process(PaymentProcessor.java:123)'
            },
            {
                level: 'WARN',
                message: 'Suspicious payment pattern detected',
                context: { 
                    userId: `user_${Math.floor(Math.random() * 1000)}`,
                    amount: (Math.random() * 5000).toFixed(2),
                    riskScore: 0.78
                }
            },
            {
                level: 'DEBUG',
                message: 'Payment validation passed',
                context: { 
                    validationRules: ['amount', 'currency', 'card'],
                    time: '15ms'
                }
            }
        ];
        
        const event = paymentEvents[Math.floor(Math.random() * paymentEvents.length)];
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: event.level,
            service: 'payment-service',
            host: 'payment-pod-01',
            thread: 'payment-worker-2',
            message: event.message,
            exception: event.exception,
            stackTrace: event.stackTrace,
            context: event.context
        });
    }
    
    // === ИНЖЕКЦИЯ ОШИБОК ===
    
    injectError(errorType) {
        const errors = {
            stackoverflow: this.injectStackOverflowError.bind(this),
            memoryleak: this.injectMemoryLeakError.bind(this),
            deadlock: this.injectDeadlockError.bind(this),
            timeout: this.injectTimeoutError.bind(this)
        };
        
        if (errors[errorType]) {
            errors[errorType]();
        }
    }
    
    injectStackOverflowError() {
        const timestamp = this.getFormattedTimestamp();
        
        this.addRealLog({
            timestamp: timestamp,
            level: 'ERROR',
            service: 'user-service',
            host: 'pod-user-service-01',
            thread: 'http-nio-8080-exec-5',
            message: 'java.lang.StackOverflowError: null',
            exception: 'java.lang.StackOverflowError',
            stackTrace: `at com.example.UserService.processUser(UserService.java:45)
at com.example.UserService.processUser(UserService.java:46)
at com.example.UserService.processUser(UserService.java:46)
at com.example.UserService.processUser(UserService.java:46)
[Repeated 1024 times]`,
            context: { 
                thread: 'http-nio-8080-exec-5',
                memory: 'heap: 512MB/2GB, non-heap: 85MB/256MB'
            }
        });
    }
    
    injectMemoryLeakError() {
        const timestamp = this.getFormattedTimestamp();
        
        this.addRealLog({
            timestamp: timestamp,
            level: 'ERROR',
            service: 'cache-service',
            host: 'pod-cache-service-02',
            thread: 'scheduled-pool-1',
            message: 'java.lang.OutOfMemoryError: Java heap space',
            exception: 'java.lang.OutOfMemoryError: Java heap space',
            stackTrace: `at java.util.Arrays.copyOf(Arrays.java:3332)
at java.lang.AbstractStringBuilder.ensureCapacityInternal(AbstractStringBuilder.java:124)
at java.lang.AbstractStringBuilder.append(AbstractStringBuilder.java:448)
at java.lang.StringBuilder.append(StringBuilder.java:136)`,
            context: { 
                memory: 'heap: 1.9GB/2GB, non-heap: 120MB/256MB',
                gc: 'Full GC triggered 15 times in last minute'
            }
        });
    }
    
    injectDeadlockError() {
        const timestamp = this.getFormattedTimestamp();
        
        this.addRealLog({
            timestamp: timestamp,
            level: 'ERROR',
            service: 'order-service',
            host: 'pod-order-service-03',
            thread: 'Thread-45',
            message: 'Deadlock detected in database transactions',
            exception: 'org.springframework.dao.DeadlockLoserDataAccessException',
            stackTrace: `at org.springframework.jdbc.support.SQLErrorCodeSQLExceptionTranslator.doTranslate(SQLErrorCodeSQLExceptionTranslator.java:267)
at com.mysql.cj.jdbc.exceptions.SQLError.createSQLException(SQLError.java:129)
at com.mysql.cj.jdbc.exceptions.SQLError.createSQLException(SQLError.java:97)
Lock wait timeout exceeded; try restarting transaction`,
            context: { 
                transactionIds: ['txn_12345', 'txn_67890'],
                tables: ['orders', 'order_items'],
                duration: '30s'
            }
        });
    }
    
    injectTimeoutError() {
        const timestamp = this.getFormattedTimestamp();
        
        this.addRealLog({
            timestamp: timestamp,
            level: 'ERROR',
            service: 'api-gateway',
            host: 'gateway-pod-01',
            thread: 'reactor-http-nio-2',
            message: 'Read timeout interacting with external service',
            exception: 'java.net.SocketTimeoutException: Read timed out',
            stackTrace: `at sun.nio.ch.NioSocketImpl.timedRead(NioSocketImpl.java:283)
at sun.nio.ch.NioSocketImpl.implRead(NioSocketImpl.java:309)
at sun.nio.ch.NioSocketImpl.read(NioSocketImpl.java:350)
at org.apache.http.impl.io.SessionInputBufferImpl.streamRead(SessionInputBufferImpl.java:137)`,
            context: { 
                service: 'payment-gateway-external',
                timeout: '5000ms',
                attempt: '3/3'
            }
        });
    }
    
    // === УТИЛИТЫ ===
    
    getFormattedTimestamp() {
        const now = new Date();
        return now.toISOString().replace('T', ' ').substr(0, 23);
    }
    
    generateCorrelationId() {
        return `corr_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    renderLogs() {
        const activeLevels = Array.from(document.querySelectorAll('.filter-checkbox input:checked'))
            .map(cb => cb.value);
        
        const searchText = document.querySelector('.search-input').value.toLowerCase();
        
        // Получаем выбранные сервисы из мультиселекта
        const selectedServices = Array.from(this.serviceFilter.selectedOptions)
            .map(option => option.value);
        const showAllServices = selectedServices.includes('all');
        
        const filteredLogs = this.logs.filter(log => {
            // Фильтр по уровню
            const levelMatch = activeLevels.includes(log.level);
            if (!levelMatch) return false;
            
            // Фильтр по сервису
            const serviceMatch = showAllServices || selectedServices.includes(log.service);
            if (!serviceMatch) return false;
            
            // Поиск по тексту
            const searchMatch = !searchText || 
                log.raw.toLowerCase().includes(searchText) ||
                (log.message && log.message.toLowerCase().includes(searchText)) ||
                (log.context && JSON.stringify(log.context).toLowerCase().includes(searchText));
            
            return searchMatch;
        });
        
        if (filteredLogs.length === 0) {
            this.logOutput.innerHTML = `
                <div class="no-logs">
                    <i class="fas fa-search"></i>
                    <h3>Логи не найдены</h3>
                    <p>Попробуйте изменить фильтры или запустите сценарий</p>
                </div>
            `;
            return;
        }
        
        this.logOutput.innerHTML = filteredLogs.map(log => `
            <div class="log-entry ${log.level.toLowerCase()}" data-log-id="${log.id}">
                <div class="log-entry-header">
                    <span class="log-timestamp">${log.timestamp}</span>
                    <span class="log-level ${log.level.toLowerCase()}">${log.level}</span>
                    ${log.service ? `<span class="log-service">${log.service}</span>` : ''}
                    ${log.host ? `<span class="log-host">${log.host}</span>` : ''}
                </div>
                <div class="log-message">${log.message}</div>
                ${log.exception ? `<div class="log-exception"><i class="fas fa-exclamation-triangle"></i> ${log.exception}</div>` : ''}
                ${log.stackTrace ? `<div class="stack-trace-toggle"><i class="fas fa-code"></i> Показать stack trace</div>` : ''}
            </div>
        `).join('');
        
        // Добавляем обработчики кликов на логи
        document.querySelectorAll('.log-entry').forEach(entry => {
            entry.addEventListener('click', (e) => {
                // Не открываем детали при клике на toggle
                if (e.target.closest('.stack-trace-toggle')) {
                    e.stopPropagation();
                    const toggle = e.target.closest('.stack-trace-toggle');
                    const logId = entry.dataset.logId;
                    const log = this.logs.find(l => l.id == logId);
                    
                    if (log && log.stackTrace) {
                        const isVisible = entry.classList.contains('show-stacktrace');
                        if (isVisible) {
                            entry.classList.remove('show-stacktrace');
                            toggle.innerHTML = '<i class="fas fa-code"></i> Показать stack trace';
                        } else {
                            entry.classList.add('show-stacktrace');
                            const stackTraceHtml = `<pre class="log-stacktrace">${log.stackTrace}</pre>`;
                            const stackTraceDiv = document.createElement('div');
                            stackTraceDiv.innerHTML = stackTraceHtml;
                            toggle.after(stackTraceDiv.firstChild);
                            toggle.innerHTML = '<i class="fas fa-code"></i> Скрыть stack trace';
                        }
                    }
                    return;
                }
                
                const logId = e.currentTarget.dataset.logId;
                const log = this.logs.find(l => l.id == logId);
                if (log) {
                    this.showLogDetails(log);
                    e.stopPropagation();
                }
            });
        });
    }
    
    showLogDetails(log) {
        this.detailTimestamp.textContent = log.timestamp;
        this.detailLevel.textContent = log.level;
        this.detailLevel.className = `detail-value ${log.level.toLowerCase()}`;
        this.detailService.textContent = log.service || '-';
        this.detailHost.textContent = log.host || '-';
        this.detailMessage.textContent = log.message || '-';
        this.detailStackTrace.textContent = log.stackTrace || 'Нет трейса';
        this.detailContext.textContent = log.context ? JSON.stringify(log.context, null, 2) : 'Нет контекста';
        
        this.logDetails.classList.add('show');
    }
    
    hideDetails() {
        this.logDetails.classList.remove('show');
    }
    
    updateStats() {
        this.totalLogsElement.textContent = this.logs.length;
        this.errorCountElement.textContent = this.logCounters.ERROR;
        
        if (this.lastLogTime) {
            const timeStr = this.lastLogTime.toLocaleTimeString('ru-RU', { 
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            this.lastLogTimeElement.textContent = timeStr;
        }
    }
    
    startUptimeCounter() {
        let seconds = 72 * 3600 + 15 * 60 + 43;
        
        setInterval(() => {
            seconds++;
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = seconds % 60;
            
            this.uptimeCounter.textContent = 
                `${hours.toString().padStart(2, '0')}:` +
                `${minutes.toString().padStart(2, '0')}:` +
                `${secs.toString().padStart(2, '0')}`;
        }, 1000);
    }
    
    startMetricsUpdate() {
        setInterval(() => {
            // Обновляем метрики
            const logsPerSec = this.logs.length > 0 ? 
                (Math.random() * 5 + 8).toFixed(1) : '0.0';
            const errorRate = this.logs.length > 0 ?
                ((this.logCounters.ERROR / this.logs.length) * 100).toFixed(1) : '0.0';
            const latency = Math.floor(Math.random() * 100 + 100);
            const memory = Math.floor(Math.random() * 10 + 70);
            
            this.logsPerSecElement.textContent = logsPerSec;
            this.errorRateElement.textContent = `${errorRate}%`;
            this.latencyElement.textContent = `${latency}ms`;
            this.memoryElement.textContent = `${memory}%`;
            
            // Динамически меняем цвет в зависимости от значений
            this.errorRateElement.className = `metric-value ${errorRate > 2 ? 'error' : ''}`;
            this.latencyElement.className = `metric-value ${latency > 180 ? 'warning' : ''}`;
            this.memoryElement.className = `metric-value ${memory > 85 ? 'error' : memory > 75 ? 'warning' : ''}`;
        }, 3000);
    }
    
    clearLogs() {
        this.logs = [];
        this.logCounters = { ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0 };
        this.lastLogTime = null;
        this.stopScenario();
        this.updateStats();
        this.renderLogs();
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: 'INFO',
            service: 'log-analyzer',
            host: 'localhost',
            message: 'Все логи очищены'
        });
    }
    
    exportLogs() {
        if (this.logs.length === 0) {
            alert('Нет логов для экспорта');
            return;
        }
        
        const logText = this.logs.map(log => log.raw).join('\n\n');
        const blob = new Blob([logText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `logs_${new Date().toISOString().replace(/[:.]/g, '-')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.addRealLog({
            timestamp: this.getFormattedTimestamp(),
            level: 'INFO',
            service: 'log-analyzer',
            host: 'localhost',
            message: `Экспортировано ${this.logs.length} логов`
        });
    }
    
    scrollToTop() {
        this.logOutput.scrollTop = 0;
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.logAnalyzer = new LogAnalyzer();
});
