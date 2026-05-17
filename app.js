// app.js - XRP Dashboard Logic

document.addEventListener('DOMContentLoaded', () => {
    initChart();
    fetchRealtimePrice();
    fetchDailyMetrics();
    fetchRealtimeNews();
    
    // Update Upbit data every 2 seconds for ultra real-time feel
    setInterval(fetchRealtimePrice, 2000); 
    // Update Daily Metrics every 60 seconds (just to simulate daily sync or polling)
    setInterval(fetchDailyMetrics, 60000);
    
    // Setup filter buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            updateChartData(e.target.textContent);
        });
    });
    
    // Initial fetch for 1H chart
    updateChartData('1H');
});

let xrpChart;

// Format large numbers to Korean units (억, 조)
function formatKoreanCurrency(num) {
    if (num >= 1000000000000) {
        return (num / 1000000000000).toFixed(2) + '조';
    } else if (num >= 100000000) {
        return (num / 100000000).toFixed(0) + '억';
    }
    return num.toLocaleString();
}

// Fetch XRP Price and Market Data from Upbit API
async function fetchRealtimePrice() {
    try {
        const response = await fetch('https://api.upbit.com/v1/ticker?markets=KRW-XRP');
        const data = await response.json();
        
        if (data && data.length > 0) {
            const ticker = data[0];
            const currentPrice = ticker.trade_price;
            const changeRate = (ticker.signed_change_rate * 100).toFixed(2);
            
            // 1. Update Main Price UI
            const priceEl = document.getElementById('xrp-price');
            const changeEl = document.getElementById('xrp-change');
            
            priceEl.textContent = `₩ ${currentPrice.toLocaleString()}`;
            
            if (ticker.signed_change_rate > 0) {
                changeEl.className = 'price-change positive';
                changeEl.innerHTML = `<i class="ph ph-trend-up"></i> +${changeRate}%`;
            } else if (ticker.signed_change_rate < 0) {
                changeEl.className = 'price-change negative';
                changeEl.innerHTML = `<i class="ph ph-trend-down"></i> ${changeRate}%`;
            } else {
                changeEl.className = 'price-change';
                changeEl.innerHTML = `0.00%`;
            }
            
            // 2. Update 24H Volume Metric is gone, we reverted to Daily Metrics
        }
    } catch (error) {
        console.error('Error fetching XRP price:', error);
    }
}

// Format numbers in USD format (e.g. +$124.5M)
function formatUsdMillions(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    return num.toLocaleString();
}

// Format Whale XRP Volume (e.g. 2.4B)
function formatXrpBillions(num) {
    if (num >= 1000000000) {
        return (num / 1000000000).toFixed(1) + 'B';
    }
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    return num.toLocaleString();
}

// Fetch Daily Synced On-chain Metrics from JSON
async function fetchDailyMetrics() {
    try {
        const response = await fetch('daily_metrics.json');
        const data = await response.json();
        
        if (data) {
            // 1. ETF Inflow
            const etfEl = document.getElementById('metric-etf');
            if (etfEl) {
                const sign = data.etf_net_inflow_usd > 0 ? '+' : '';
                etfEl.textContent = `${sign}$${formatUsdMillions(data.etf_net_inflow_usd)}`;
                etfEl.className = `metric-value ${data.etf_net_inflow_usd > 0 ? 'positive' : 'negative'}`;
            }
            
            // 2. Active Addresses
            const addrEl = document.getElementById('metric-addresses');
            if (addrEl) {
                const trend = data.active_addresses_change_pct > 0 ? 'up' : 'down';
                const icon = trend === 'up' ? 'arrow-up-right' : 'arrow-down-right';
                addrEl.innerHTML = `${data.active_addresses_24h.toLocaleString()} <span class="trend ${trend}"><i class="ph ph-${icon}"></i> ${Math.abs(data.active_addresses_change_pct)}%</span>`;
            }
            
            // 3. Whale Movements
            const whaleEl = document.getElementById('metric-whale');
            if (whaleEl) {
                whaleEl.innerHTML = `${formatXrpBillions(data.whale_movements_xrp)} XRP <span class="trend down"><i class="ph ph-warning-circle"></i> 주의</span>`;
                whaleEl.className = 'metric-value negative';
            }
            
            // 4. Daily TPS
            const tpsEl = document.getElementById('metric-tps');
            if (tpsEl) {
                tpsEl.textContent = `${data.daily_tps_avg.toLocaleString()} TPS`;
            }
        }
    } catch (error) {
        console.error('Error fetching daily metrics:', error);
    }
}

// Initialize Chart.js with empty data first
function initChart() {
    const ctx = document.getElementById('xrpChart').getContext('2d');
    
    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(0, 133, 192, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 133, 192, 0.0)');

    xrpChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'XRP Price',
                data: [],
                borderColor: '#0085C0',
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: '#26a5d7',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.1 // Slight curve
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(22, 27, 34, 0.9)',
                    titleColor: '#8b949e',
                    bodyColor: '#fff',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 10,
                    displayColors: false,
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        label: function(context) {
                            return `₩ ${context.parsed.y.toLocaleString()}`;
                        }
                    }
                }
            },
            scales: {
                x: { display: false },
                y: { display: false }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });
}

// Fetch real chart data from Upbit based on timeframe
async function updateChartData(timeframe) {
    let endpoint = '';
    let count = 0;
    
    switch(timeframe) {
        case '1H':
            endpoint = 'minutes/3';
            count = 20; // 3m * 20 = 60m (1H)
            break;
        case '1D':
            endpoint = 'minutes/60';
            count = 24; // 1h * 24 = 1D
            break;
        case '1W':
            endpoint = 'days';
            count = 7;
            break;
        case '1M':
            endpoint = 'days';
            count = 30;
            break;
        case '1Y':
            endpoint = 'weeks';
            count = 52;
            break;
    }
    
    try {
        const response = await fetch(`https://api.upbit.com/v1/candles/${endpoint}?market=KRW-XRP&count=${count}`);
        const data = await response.json();
        
        // Upbit returns latest first, so reverse to chronological order
        data.reverse();
        
        const prices = data.map(candle => candle.trade_price);
        const labels = data.map(candle => {
            const date = new Date(candle.candle_date_time_kst);
            if (timeframe === '1H' || timeframe === '1D') {
                return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
            } else {
                return `${date.getMonth()+1}/${date.getDate()}`;
            }
        });
        
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        // Add 5% padding
        const padding = (maxPrice - minPrice) * 0.05;
        
        xrpChart.data.labels = labels;
        xrpChart.data.datasets[0].data = prices;
        xrpChart.options.scales.y.min = minPrice - padding;
        xrpChart.options.scales.y.max = maxPrice + padding;
        xrpChart.update();
        
    } catch (error) {
        console.error('Error fetching chart data:', error);
    }
}

// Fetch Real-time News via Google News RSS (parsed through rss2json)
async function fetchRealtimeNews() {
    const rssUrl = encodeURIComponent('https://news.google.com/rss/search?q=XRP+crypto&hl=ko&gl=KR&ceid=KR:ko');
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`;
    
    try {
        const response = await fetch(apiUrl);
        const data = await response.json();
        const container = document.getElementById('news-container');
        
        if (data && data.status === 'ok' && data.items.length > 0) {
            container.innerHTML = ''; // Clear loading
            
            // Get top 3 news
            const topNews = data.items.slice(0, 3);
            
            topNews.forEach(item => {
                // Try to extract source name if possible (usually in title "Title - Source")
                let title = item.title;
                let source = "Google News";
                if (title.includes(' - ')) {
                    const parts = title.split(' - ');
                    source = parts.pop();
                    title = parts.join(' - ');
                }
                
                // Format date
                const date = new Date(item.pubDate);
                const timeStr = `${date.getMonth()+1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
                
                const newsEl = document.createElement('a');
                newsEl.href = item.link;
                newsEl.target = '_blank';
                newsEl.className = 'news-item glass-panel';
                newsEl.innerHTML = `
                    <div class="news-title">${title}</div>
                    <div class="news-meta">
                        <span class="news-source">${source}</span>
                        <span class="news-date">${timeStr}</span>
                    </div>
                `;
                container.appendChild(newsEl);
            });
        } else {
            container.innerHTML = '<div class="news-loading">뉴스를 불러올 수 없습니다.</div>';
        }
    } catch (error) {
        console.error('Error fetching news:', error);
        document.getElementById('news-container').innerHTML = '<div class="news-loading">뉴스를 불러오는 중 오류가 발생했습니다.</div>';
    }
}
