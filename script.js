
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

const form = document.getElementById("weatherForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const statusMessage = document.getElementById("status");

const weatherContent = document.getElementById("weatherContent");
const cityName = document.getElementById("cityName");
const weatherDescription = document.getElementById("weatherDescription");
const temperature = document.getElementById("temperature");
const temperatureRange = document.getElementById("temperatureRange");
const weatherIcon = document.getElementById("weatherIcon");
const forecastContainer = document.getElementById("forecastContainer");

// Weather code mapping
const weatherCodes = {
    0: { label: "Clear Sky", icon: "☀️" },
    1: { label: "Mainly Clear", icon: "🌤️" },
    2: { label: "Partly Cloudy", icon: "⛅" },
    3: { label: "Overcast", icon: "☁️" },
    45: { label: "Foggy", icon: "🌫️" },
    48: { label: "Depositing Rime Fog", icon: "🌫️" },
    51: { label: "Light Drizzle", icon: "🌦️" },
    53: { label: "Moderate Drizzle", icon: "🌦️" },
    55: { label: "Heavy Drizzle", icon: "🌧️" },
    61: { label: "Light Rain", icon: "🌧️" },
    63: { label: "Moderate Rain", icon: "🌧️" },
    65: { label: "Heavy Rain", icon: "🌧️" },
    71: { label: "Light Snow", icon: "🌨️" },
    73: { label: "Moderate Snow", icon: "❄️" },
    75: { label: "Heavy Snow", icon: "❄️" },
    80: { label: "Rain Showers", icon: "🌦️" },
    81: { label: "Moderate Showers", icon: "🌧️" },
    82: { label: "Heavy Showers", icon: "⛈️" },
    95: { label: "Thunderstorm", icon: "⛈️" },
    96: { label: "Thunderstorm with Hail", icon: "⛈️" },
    99: { label: "Heavy Thunderstorm", icon: "⛈️" }
};

function getWeatherInfo(code) {
    return weatherCodes[code] || {
        label: "Unknown Conditions",
        icon: "🌡️"
    };
}

// Find city using Geocoding API
async function findCity(name) {
    const url = `${GEO_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Search service is unavailable. Try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the city name.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}

// Get weather information
async function getWeather(lat, lon) {
    const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: "temperature_2m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        forecast_days: 5,
        timezone: "auto"
    });

    const response = await fetch(`${WEATHER_API}?${params}`);

    if (!response.ok) {
        throw new Error("Unable to load weather data. Please try again.");
    }

    return await response.json();
}

// Display current weather
function displayCurrentWeather(city, weather) {
    const current = weather.current;
    const daily = weather.daily;
    const info = getWeatherInfo(current.weather_code);

    cityName.textContent = `${city.name}, ${city.country}`;
    weatherDescription.textContent = info.label;
    temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
    weatherIcon.textContent = info.icon;

    temperatureRange.textContent =
        `Today's range: ${Math.round(daily.temperature_2m_min[0])}°C - ${Math.round(daily.temperature_2m_max[0])}°C`;
}

// Display five-day forecast
function displayForecast(weather) {
    forecastContainer.replaceChildren();

    const daily = weather.daily;

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(daily.weather_code[index]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = new Date(date + "T00:00:00").toLocaleDateString(
            "en-US",
            { weekday: "short" }
        );

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = info.icon;

        const description = document.createElement("p");
        description.textContent = info.label;

        const maxTemp = document.createElement("strong");
        maxTemp.textContent = `${Math.round(daily.temperature_2m_max[index])}°C`;

        const minTemp = document.createElement("p");
        minTemp.textContent = `Min: ${Math.round(daily.temperature_2m_min[index])}°C`;

        card.append(day, icon, description, maxTemp, minTemp);
        forecastContainer.appendChild(card);
    });
}

// Search weather
async function searchWeather(city) {
    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
    statusMessage.textContent = "Fetching weather information...";
    weatherContent.hidden = true;

    try {
        const location = await findCity(city);

        const weather = await getWeather(
            location.latitude,
            location.longitude
        );

        displayCurrentWeather(location, weather);
        displayForecast(weather);

        weatherContent.hidden = false;
        statusMessage.textContent = "Weather updated successfully!";

        localStorage.setItem("lastCity", city);

    } catch (error) {
        statusMessage.textContent = error.message;
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// Form submission
form.addEventListener("submit", function (event) {
    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {
        statusMessage.textContent = "Please enter a city name.";
        cityInput.focus();
        return;
    }

    if (!/^[\p{L}\p{M}\s.'-]+$/u.test(city)) {
        statusMessage.textContent = "Please enter a valid city name.";
        return;
    }

    searchWeather(city);
});

// Load last searched city
window.addEventListener("DOMContentLoaded", function () {
    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        cityInput.value = lastCity;
        searchWeather(lastCity);
    }
});
