/**
 * Weather App - Vanilla JavaScript
 * A beginner-friendly weather application using OpenWeatherMap API
 * 
 * Features:
 * - Search weather by city name
 * - Display temperature, condition, humidity, wind speed
 * - Recent searches (stored in localStorage)
 * - Loading and error states
 * - Cache for performance optimization
 * 
 * To use:
 * 1. Get a free API key from https://openweathermap.org/api
 * 2. Replace API_KEY below or the app will prompt you
 */

// ========================================
// CONFIGURATION
// ========================================

// IMPORTANT: Replace with your OpenWeatherMap API key
// Get one free at: https://openweathermap.org/api
const DEFAULT_API_KEY = ''; // Your API key here

// OpenWeatherMap API URL
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Maximum recent searches to store
const MAX_RECENT_SEARCHES = 5;

// ========================================
// STATE MANAGEMENT
// ========================================

// Application state
const appState = {
    apiKey: DEFAULT_API_KEY,
    // Cache the last successful weather result for quick re-access
    weatherCache: null,
    // Debounce timer for search input
    debounceTimer: null
};

// ========================================
// DOM ELEMENTS
// ========================================

// Cache DOM references for better performance
const DOM = {
    // Form and input
    searchForm: document.getElementById('search-form'),
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    
    // Weather display
    weatherSection: document.getElementById('weather-display'),
    cityName: document.getElementById('city-name'),
    temperature: document.getElementById('temperature'),
    weatherCondition: document.getElementById('weather-condition'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    weatherIcon: document.getElementById('weather-icon'),
    
    // Loading and error states
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('error-message'),
    errorText: document.getElementById('error-text'),
    
    // Recent searches
    recentList: document.getElementById('recent-list'),
    noRecent: document.getElementById('no-recent')
};

// ========================================
// WEATHER DATA STRUCTURE
// ========================================

/**
 * Creates a structured weather data object
 * @param {Object} data - Raw API response data
 * @returns {Object} Structured weather data
 */
function createWeatherData(data) {
    return {
        city: data.name,
        temperature: Math.round(data.main.temp),
        condition: data.weather[0].description,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        icon: data.weather[0].icon,
        timestamp: Date.now()
    };
}

// ========================================
// API HANDLING
// ========================================

/**
 * Gets API key from user if not configured
 * @returns {Promise<string>} API key
 */
async function getApiKey() {
    if (appState.apiKey && appState.apiKey.trim() !== '') {
        return appState.apiKey;
    }
    
    // Try to get from localStorage
    const storedKey = localStorage.getItem('weatherApiKey');
    if (storedKey) {
        appState.apiKey = storedKey;
        return storedKey;
    }
    
    // Prompt user for API key
    const key = prompt(
        'Please enter your OpenWeatherMap API key:\n' +
        'Get a free key at: https://openweathermap.org/api\n' +
        '(The key will be saved for future use)'
    );
    
    if (key && key.trim()) {
        appState.apiKey = key.trim();
        localStorage.setItem('weatherApiKey', appState.apiKey);
        return appState.apiKey;
    }
    
    throw new Error('API key is required to fetch weather data');
}

/**
 * Fetches weather data from OpenWeatherMap API
 * @param {string} city - City name to search for
 * @returns {Promise<Object>} Parsed weather data
 * @throws {Error} Descriptive error messages
 */
async function fetchWeather(city) {
    // Validate input
    if (!city || !city.trim()) {
        throw new Error('Please enter a city name');
    }
    
    const trimmedCity = city.trim();
    
    // Check cache first to avoid duplicate API calls
    if (appState.weatherCache && 
        appState.weatherCache.city.toLowerCase() === trimmedCity.toLowerCase() &&
        Date.now() - appState.weatherCache.timestamp < 10 * 60 * 1000) { // 10 min cache
        console.log('Returning cached weather data');
        return appState.weatherCache;
    }
    
    // Get API key
    const apiKey = await getApiKey();
    
    // Build API URL
    const url = `${API_BASE_URL}?q=${encodeURIComponent(trimmedCity)}&appid=${apiKey}&units=metric`;
    
    console.log('Fetching weather for:', trimmedCity);
    
    // Make API request
    const response = await fetch(url);
    
    // Handle different error responses
    if (response.status === 401) {
        // Invalid API key
        localStorage.removeItem('weatherApiKey');
        appState.apiKey = '';
        throw new Error('Invalid API key. Please check your OpenWeatherMap API key.');
    }
    
    if (response.status === 404) {
        // City not found
        throw new Error(`City "${trimmedCity}" not found. Please check the spelling and try again.`);
    }
    
    if (!response.ok) {
        // Network error or other issues
        throw new Error('Unable to fetch weather data. Please check your internet connection and try again.');
    }
    
    // Parse response
    const data = await response.json();
    
    // Validate response structure
    if (!data.main || !data.weather || !data.weather[0]) {
        throw new Error('Unexpected response from weather service. Please try again.');
    }
    
    // Create structured weather data
    const weatherData = createWeatherData(data);
    
    // Cache the result
    appState.weatherCache = weatherData;
    
    return weatherData;
}

// ========================================
// UI RENDERING
// ========================================

/**
 * Displays weather data in the UI
 * @param {Object} data - Structured weather data
 */
function displayWeather(data) {
    // Update city name
    DOM.cityName.textContent = data.city;
    
    // Update temperature (Celsius)
    DOM.temperature.textContent = data.temperature;
    
    // Update weather condition (capitalize first letter)
    DOM.weatherCondition.textContent = data.condition.charAt(0).toUpperCase() + data.condition.slice(1);
    
    // Update humidity
    DOM.humidity.textContent = `${data.humidity}%`;
    
    // Update wind speed
    DOM.windSpeed.textContent = `${data.windSpeed} m/s`;
    
    // Update weather icon
    const iconUrl = `https://openweathermap.org/img/wn/${data.icon}@2x.png`;
    DOM.weatherIcon.src = iconUrl;
    DOM.weatherIcon.alt = data.condition;
    DOM.weatherIcon.hidden = false;
    
    // Show weather section
    DOM.weatherSection.classList.add('active');
    
    console.log('Weather displayed:', data.city);
}

/**
 * Shows loading indicator
 * @param {boolean} isLoading - Whether to show or hide loading
 */
function showLoading(isLoading) {
    if (isLoading) {
        DOM.loading.classList.add('active');
        DOM.weatherSection.classList.remove('active');
        DOM.errorMessage.classList.remove('active');
    } else {
        DOM.loading.classList.remove('active');
    }
}

/**
 * Shows error message to user
 * @param {string} message - Error message to display
 */
function showError(message) {
    DOM.errorText.textContent = message;
    DOM.errorMessage.classList.add('active');
    DOM.weatherSection.classList.remove('active');
    DOM.loading.classList.remove('active');
    
    console.error('Weather error:', message);
}

// ========================================
// LOCAL STORAGE - RECENT SEARCHES
// ========================================

/**
 * Saves city to recent searches in localStorage
 * @param {string} city - City name to save
 */
function saveRecentSearch(city) {
    if (!city || !city.trim()) return;
    
    const trimmedCity = city.trim();
    
    // Get existing recent searches
    let recentSearches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    
    // Remove if already exists (to move to top)
    recentSearches = recentSearches.filter(c => c.toLowerCase() !== trimmedCity.toLowerCase());
    
    // Add to beginning
    recentSearches.unshift(trimmedCity);
    
    // Limit to max items
    if (recentSearches.length > MAX_RECENT_SEARCHES) {
        recentSearches = recentSearches.slice(0, MAX_RECENT_SEARCHES);
    }
    
    // Save to localStorage
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
    
    // Re-render the list
    loadRecentSearch();
}

/**
 * Loads recent searches from localStorage and renders them
 */
function loadRecentSearch() {
    const recentSearches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    
    // Clear current list
    DOM.recentList.innerHTML = '';
    
    // Show/hide "no recent" message
    if (recentSearches.length === 0) {
        DOM.noRecent.classList.add('active');
    } else {
        DOM.noRecent.classList.remove('active');
        
        // Create buttons for each recent search
        recentSearches.forEach(city => {
            const li = document.createElement('li');
            
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'recent-btn';
            button.setAttribute('aria-label', `Load weather for ${city}`);
            button.textContent = city;
            
            // Add click handler
            button.addEventListener('click', () => {
                loadWeatherFromRecent(city);
            });
            
            li.appendChild(button);
            DOM.recentList.appendChild(li);
        });
    }
}

/**
 * Removes a city from recent searches
 * @param {string} city - City to remove
 */
function removeRecentSearch(city) {
    let recentSearches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    recentSearches = recentSearches.filter(c => c.toLowerCase() !== city.toLowerCase());
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
    loadRecentSearch();
}

// ========================================
// EVENT HANDLING
// ========================================

/**
 * Handles search form submission
 * @param {Event} event - Form submit event
 */
async function handleSearch(event) {
    // Prevent form from submitting traditionally
    event.preventDefault();
    
    // Get city value
    const city = DOM.cityInput.value.trim();
    
    // Validate input
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    // Clear previous errors
    DOM.errorMessage.classList.remove('active');
    
    // Show loading state
    showLoading(true);
    
    try {
        // Fetch weather data
        const weatherData = await fetchWeather(city);
        
        // Display weather
        displayWeather(weatherData);
        
        // Save to recent searches
        saveRecentSearch(weatherData.city);
        
    } catch (error) {
        // Show error message
        showError(error.message || 'An unexpected error occurred');
    } finally {
        // Hide loading
        showLoading(false);
    }
}

/**
 * Loads weather for a city from recent searches
 * @param {string} city - City name to load
 */
async function loadWeatherFromRecent(city) {
    // Update input value
    DOM.cityInput.value = city;
    
    // Trigger search
    DOM.cityInput.dispatchEvent(new Event('submit'));
}

// ========================================
// OPTIONAL: DEBOUNCE SEARCH INPUT
// ========================================

/**
 * Debounces the search input to reduce API calls
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 */
function debounce(func, delay = 500) {
    return function(...args) {
        clearTimeout(appState.debounceTimer);
        appState.debounceTimer = setTimeout(() => func.apply(this, args), delay);
    };
}

// ========================================
// OPTIONAL: GEOLOCATION WEATHER
// ========================================

/**
 * Gets weather for current location using Geolocation API
 * Note: Requires HTTPS in production
 * 
 * Uncomment to enable:
 * 
 * async function getCurrentLocationWeather() {
 *     if (!navigator.geolocation) {
 *         showError('Geolocation is not supported by your browser');
 *         return;
 *     }
 *     
 *     showLoading(true);
 *     
 *     navigator.geolocation.getCurrentPosition(
 *         async (position) => {
 *             try {
 *                 const { latitude, longitude } = position.coords;
 *                 const apiKey = await getApiKey();
 *                 const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;
 *                 
 *                 const response = await fetch(url);
 *                 if (!response.ok) throw new Error('Weather not found');
 *                 
 *                 const data = await response.json();
 *                 const weatherData = createWeatherData(data);
 *                 
 *                 displayWeather(weatherData);
 *                 saveRecentSearch(weatherData.city);
 *             } catch (error) {
 *                 showError('Unable to get weather for your location');
 *             } finally {
 *                 showLoading(false);
 *             }
 *         },
 *         (error) => {
 *             showError('Unable to get your location. Please enable location access.');
 *             showLoading(false);
 *         }
 *     );
 * }
 */

// ========================================
// OPTIONAL: THEME TOGGLE
// ========================================

/**
 * Dark/Light theme toggle
 * Uncomment to enable in HTML and CSS:
 * 
 * In HTML, add: <button id="theme-toggle">Toggle Theme</button>
 * In CSS, add light theme variables
 * 
 * const themeToggle = document.getElementById('theme-toggle');
 * let isDarkMode = true;
 * 
 * function toggleTheme() {
 *     isDarkMode = !isDarkMode;
 *     document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
 * }
 * 
 * if (themeToggle) {
 *     themeToggle.addEventListener('click', toggleTheme);
 * }
 */

// ========================================
// OPTIONAL: TEMPERATURE UNIT TOGGLE
// ========================================

/**
 * Temperature unit toggle (°C / °F)
 * Basic structure provided - implement as needed
 * 
 * let useCelsius = true;
 * 
 * function toggleTemperatureUnit() {
 *     useCelsius = !useCelsius;
 *     // Recalculate and update display
 *     if (appState.weatherCache) {
 *         const temp = useCelsius ? appState.weatherCache.temperature : 
 *             Math.round(appState.weatherCache.temperature * 9/5 + 32);
 *         DOM.temperature.textContent = temp;
 *         // Update unit display
 *     }
 * }
 */

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initializes the application
 */
function init() {
    console.log('Weather App initialized');
    
    // Load recent searches from localStorage
    loadRecentSearch();
    
    // Set up form submit handler
    DOM.searchForm.addEventListener('submit', handleSearch);
    
    // Set up input debouncing (optional - uncomment to enable)
    // DOM.cityInput.addEventListener('input', debounce(() => {
    //     const city = DOM.cityInput.value.trim();
    //     if (city.length >= 3) {
    //         // Could implement autocomplete here
    //     }
    // }));
    
    // Focus input on page load for better UX
    DOM.cityInput.focus();
    
    console.log('Ready to search weather!');
}

// Run initialization when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ========================================
// EXPORT FOR TESTING (optional)
// ========================================

// Make functions available globally for testing
window.WeatherApp = {
    fetchWeather,
    displayWeather,
    saveRecentSearch,
    loadRecentSearch,
    handleSearch,
    loadWeatherFromRecent,
    showError,
    showLoading,
    getApiKey,
    createWeatherData
};
