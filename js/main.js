const searchInput = document.querySelector(".search-input");
const searchBtn = document.querySelector(".search-btn");
const suggestionsList = document.querySelector(".suggestions-list");

const cityNameElement = document.querySelector(".weather-location h2");

const temperatureElement = document.querySelector(".weather-temperature h1");

const feelsLikeElement = document.querySelector(".detail-card:nth-child(1) h3");

const humidityElement = document.querySelector(".detail-card:nth-child(2) h3");

const windElement = document.querySelector(".detail-card:nth-child(3) h3");

const precipitationElement = document.querySelector(".detail-card:nth-child(4) h3");

const weatherIconElement = document.querySelector(".weather-icon");

const dateElement = document.querySelector(".weather-location p");


const forecastList = document.querySelector(".forecast-list");

const hourlyList = document.querySelector(".hourly-list");

const daySelect = document.querySelector(".day-select");

let selectedWeatherData = null;

const unitsBtn = document.querySelector(".units-btn");

let isMetric = localStorage.getItem("isMetric") !== "false";

let selectedCity = null;

const unitsDropdown = document.querySelector(".units-dropdown");
const unitOptions = document.querySelectorAll(".unit-option");

const loadingMessage = document.querySelector(".loading-message");


let selectedSuggestionIndex = -1;
let currentSuggestions = [];

async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather data");
    }

    const data = await response.json();

    return data;
}


async function getCities(cityName) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for cities");
    }

    const data = await response.json();

    return data.results || [];
}



//////////////////////////////////////

function displaySuggestions(cities) {
    suggestionsList.innerHTML = "";

    currentSuggestions = cities;
    selectedSuggestionIndex = -1;

    if (cities.length === 0) {
        suggestionsList.style.display = "none";
        return;
    }

    cities.forEach((city, index) => {
        const item = document.createElement("div");

        item.classList.add("suggestion-item");

        item.innerHTML = `
            ${city.name}
            <small>
                ${city.admin1 || ""} ${city.country || ""}
            </small>
        `;

        item.addEventListener("click", () => {
            selectCity(city);
        });

        suggestionsList.appendChild(item);
    });

    suggestionsList.style.display = "block";
}


searchInput.addEventListener("keydown", (event) => {

    const items = suggestionsList.querySelectorAll(".suggestion-item");

    if (items.length === 0) return;

    if (event.key === "ArrowDown") {

        event.preventDefault();

        selectedSuggestionIndex++;

        if (selectedSuggestionIndex >= items.length) {
            selectedSuggestionIndex = 0;
        }

    } else if (event.key === "ArrowUp") {

        event.preventDefault();

        selectedSuggestionIndex--;

        if (selectedSuggestionIndex < 0) {
            selectedSuggestionIndex = items.length - 1;
        }

    } else if (event.key === "Enter") {

        if (selectedSuggestionIndex !== -1) {
            event.preventDefault();

            selectCity(currentSuggestions[selectedSuggestionIndex]);
        }

    } else if (event.key === "Escape") {

        suggestionsList.style.display = "none";
        selectedSuggestionIndex = -1;

        return;
    }

    items.forEach((item, index) => {
        item.classList.toggle(
            "active",
            index === selectedSuggestionIndex
        );
    });

});

async function selectCity(city) {
    searchInput.value = city.name;
    suggestionsList.style.display = "none";

    loadingMessage.textContent = "Loading weather...";

    try {
        const weatherData = await getWeather(
            city.latitude,
            city.longitude
            
        );
        loadingMessage.textContent = "";
        
        selectedWeatherData = weatherData;
        selectedCity = city;

        localStorage.setItem("lastCity", JSON.stringify(city));

        displayCurrentWeather(city, weatherData);
        displayForecast(weatherData);

        daySelect.innerHTML = "";

weatherData.daily.time.forEach(date => {

    const option = document.createElement("option");

    option.value = date;

    option.textContent = new Date(date).toLocaleDateString("en-US", {
        weekday: "long"
    });

    daySelect.appendChild(option);

});

        const today = weatherData.current.time.split("T")[0];

        daySelect.value = today;

        displayHourlyForecast(weatherData, today);

        console.log("Weather data:", weatherData);

    } catch (error) {
    console.error("Weather error:", error);

    loadingMessage.textContent =
        "Unable to load weather. Please try again.";
}
}

/////////////////////////////////////////////////////


let searchTimeout;

searchInput.addEventListener("input", () => {
    const cityName = searchInput.value.trim();

    


    const error = validateCityInput(searchInput.value);

if (error) {
    loadingMessage.textContent = error;
    suggestionsList.style.display = "none";
    return;
}

loadingMessage.textContent = "";

    clearTimeout(searchTimeout);

    if (cityName.length < 2) {
        suggestionsList.style.display = "none";
        return;
    }

    searchTimeout = setTimeout(async () => {
        try {
            const cities = await getCities(cityName);

            displaySuggestions(cities);

        } catch (error) {
            console.error("City search error:", error);
            suggestionsList.style.display = "none";
        }
    }, 400);
});





searchBtn.addEventListener("click", async () => {
    const error = validateCityInput(searchInput.value);

    if (error) {
        loadingMessage.textContent = error;
        suggestionsList.style.display = "none";
        return;
    }

    loadingMessage.textContent = "";

    try {
        const cities = await getCities(searchInput.value.trim());

        if (cities.length === 0) {
            loadingMessage.textContent = "City not found. Try another name.";
            return;
        }

        selectCity(cities[0]);

    } catch (error) {
        loadingMessage.textContent = "Unable to search. Please try again.";
    }
});






daySelect.addEventListener("change", () => {

    if (!selectedWeatherData) {
        return;
    }

    displayHourlyForecast(
        selectedWeatherData,
        daySelect.value
    );

});




unitsBtn.addEventListener("click", () => {
    unitsDropdown.classList.toggle("show");
});



function displayCurrentWeather(city, weatherData) {

    const current = weatherData.current;

    const localDate = new Date(current.time);

dateElement.textContent = localDate.toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
});

    cityNameElement.textContent = city.name;

    temperatureElement.textContent =
    formatTemperature(current.temperature_2m);
    
    feelsLikeElement.textContent =
    formatTemperature(current.apparent_temperature);

    humidityElement.textContent =
        `${current.relative_humidity_2m}%`;

    windElement.textContent =
    formatWind(current.wind_speed_10m);
        
    precipitationElement.textContent =
        `${current.precipitation} mm`;

        console.log("Current precipitation:", current.precipitation);
console.log("Current weather:", current);

const weatherInfo = getWeatherInfo(current.weather_code);

weatherIconElement.innerHTML =
    `<img src="images/${weatherInfo.icon}" alt="${weatherInfo.description}">`;




console.log("daoly weather:",weatherData.daily);
}




function getWeatherInfo(code) {

    if (code === 0) {
        return { icon: "icon-sunny.webp" , description: "clear sky "};
    }

    if (code === 1  ||  code === 2) {
        return { icon: "icon-partly-cloudy.webp", description: "partly cloudy "};
    }

    if (code === 3) {
        return { icon: "icon-overcast.webp", description: "cloudy"};
    }

        if (code >= 45 && code <= 48) {
        return { icon: "icon-fog.webp", description: "foggy"};
    }

        if (code >= 51 && code <= 67) {
        return { icon: "icon-rain.webp", description: "rainy "};
    }

        if (code >= 71 && code <= 77) {
        return { icon: "icon-snow.webp", description: "Snowy" };
    }

    if (code >= 80 && code <= 82) {
        return { icon: "icon-rain.webp", description: "Rain showers" };
    }

    if (code >= 85 && code <= 86) {
        return { icon: "icon-drizzle.webp", description: "Snow showers" };
    }

        if (code >= 95 && code <= 99) {
        return { icon: "icon-storm.webp", description: "tunderstorm"};
    }

        return { icon: "🌡️", description: "Unknown" };

}




function formatTemperature(value) {

    if (isMetric) {
        return `${Math.round(value)}°`;
    }

    return `${Math.round(value * 9 / 5 + 32)}°`;
}


function formatWind(value) {

    if (isMetric) {
        return `${value} km/h`;
    }

    return `${Math.round(value * 0.621371)} mph`;
}





function displayForecast(weatherData) {

    const daily = weatherData.daily;

    forecastList.innerHTML = "";

    daily.time.forEach((date, index) => {

        const dayName = new Date(date).toLocaleDateString("en-US", {
            weekday: "short"
        });
        const weatherInfo = getWeatherInfo(daily.weather_code[index]);
        

        const forecastItem = document.createElement("div");

        forecastItem.classList.add("forecast-item");

        forecastItem.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <span class="forecast-icon">
    <img src="images/${weatherInfo.icon}" alt="${weatherInfo.description}">
</span>
            <span class="forecast-high">
                ${formatTemperature(daily.temperature_2m_max[index])}
            </span>
            <span class="forecast-low">
                ${formatTemperature(daily.temperature_2m_min[index])}
            </span>
        `;

        forecastList.appendChild(forecastItem);
    });
}




function displayHourlyForecast(weatherData, selectedDate) {

    const hourly = weatherData.hourly;

    hourlyList.innerHTML = "";

    hourly.time.forEach((time, index) => {

    if (!time.startsWith(selectedDate)) {
        return;
    }

    const hourNumber = new Date(time).getHours();

    if (hourNumber < 15 || hourNumber > 22) {
        return;
    }

        const weatherInfo = getWeatherInfo(hourly.weather_code[index]);

        const hour = new Date(time).toLocaleTimeString("en-US", {
            hour: "numeric",
            hour12: true
        });

        const hourlyItem = document.createElement("div");

        hourlyItem.classList.add("hourly-item");

        hourlyItem.innerHTML = `
<span class="hourly-icon">
    <img src="images/${weatherInfo.icon}" alt="${weatherInfo.description}">
</span>
            <span class="hourly-time">${hour}</span>
            <span class="hourly-temp">
                ${formatTemperature(hourly.temperature_2m[index])}
            </span>
        `;

        hourlyList.appendChild(hourlyItem);
    });
}



unitOptions.forEach(option => {
    option.addEventListener("click", () => {
        isMetric = option.dataset.unit === "metric";

        localStorage.setItem("isMetric", isMetric);

        unitsDropdown.classList.remove("show");

        if (!selectedWeatherData) return;

        displayCurrentWeather(selectedCity, selectedWeatherData);
        displayForecast(selectedWeatherData);
        displayHourlyForecast(selectedWeatherData, daySelect.value);
    });
});



const savedCity = localStorage.getItem("lastCity");

if (savedCity) {
    selectCity(JSON.parse(savedCity));
}


function validateCityInput(value) {
    const city = value.trim();

    if (city === "") {
        return "Please enter a city name.";
    }

    if (/\d/.test(city)) {
        return "Please enter a city name, not numbers.";
    }

    const validCharacters = /^[\p{L}\p{M}\s.'’-]+$/u;

    if (!validCharacters.test(city)) {
        return "Special symbols are not allowed.";
    }

    return null;
}

console.log(validateCityInput("London"));
console.log(validateCityInput("12345"));
console.log(validateCityInput("London @#$"));
console.log(validateCityInput(""));
console.log(validateCityInput("São Paulo"));