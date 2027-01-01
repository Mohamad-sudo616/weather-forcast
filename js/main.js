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
let selectedCity = null;
const unitsDropdown = document.querySelector(".units-dropdown");
const unitOptions = document.querySelectorAll(".unit-option");
const loadingMessage = document.querySelector(".loading-message");
const dashboard = document.querySelector(".dashboard-layout");

let selectedSuggestionIndex = -1;
let currentSuggestions = [];

let searchController = null;
let weatherController = null;
let units = JSON.parse(localStorage.getItem("weatherUnits")) || {
    temperature: "celsius",
    wind: "kmh",
    precipitation: "mm"
};
async function getWeather(latitude, longitude, signal) {

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    const response = await fetch(url, { signal });

    if (!response.ok) {
        throw new Error("Unable to fetch weather data");
    }

    return await response.json();
}
async function getCities(cityName, signal) {

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=en&format=json`;

    const response = await fetch(url, { signal });

    if (!response.ok) {
        throw new Error("Unable to search for cities");
    }

    const data = await response.json();

    return data.results || [];
}


async function fetchCitySuggestions(cityName) {
    abortRequest(searchController);
    const controller = new AbortController();
    searchController = controller;
    return await getCities(
        cityName,
        controller.signal
    );
}
//////////////////////////////////////////////////////
function showInputError(title, message) {
    loadingMessage.innerHTML = `
        <div class="input-error">
            <span class="input-error-icon">!</span>
            <div class="input-error-content">
                <strong>${title}</strong>
                <p>${message}</p>
            </div>
        </div>
    `;
}


function displaySuggestions(cities) {
    suggestionsList.innerHTML = "";
    currentSuggestions = cities;
    selectedSuggestionIndex = -1;

    if (cities.length === 0) {
        suggestionsList.innerHTML = `<div class="no-match">No matching city found</div>`;
        suggestionsList.style.display = "block";
        return;
    }

    cities.forEach((city) => {
        const item = document.createElement("div");
        item.classList.add("suggestion-item");
        const cityTitle = document.createElement("span");
cityTitle.textContent = city.name;
const cityDetails = document.createElement("small");
cityDetails.textContent =
    `${city.admin1 || ""} ${city.country || ""}`;
item.append(cityTitle, cityDetails);


item.addEventListener("click", () => {
    selectCity(city);
});
suggestionsList.appendChild(item);
});
suggestionsList.style.display = "block";
}
/////////////////////////////////////////////////////
searchInput.addEventListener("keydown", async (event) => {
    const items =
    suggestionsList.querySelectorAll(".suggestion-item");
    if (event.key === "Escape") {
        suggestionsList.style.display = "none";
        selectedSuggestionIndex = -1;
        return;
    }

    if (event.key === "Enter") {
        event.preventDefault();

        if (
            selectedSuggestionIndex !== -1 &&
            currentSuggestions[selectedSuggestionIndex]
        ) {
            selectCity(
                currentSuggestions[selectedSuggestionIndex]
            );

            return;
        }

        await searchCity();

        return;
    }
    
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
    }
    items.forEach((item, index) => {
        item.classList.toggle(
            "active",
            index === selectedSuggestionIndex
        );

    });

});
///////////
async function selectCity(city) {
    abortRequest(searchController);
    suggestionsList.style.display = "none";
    currentSuggestions = [];
    selectedSuggestionIndex = -1;
    loadingMessage.textContent = "Loading weather...";
    abortRequest(weatherController);
    const controller = new AbortController();
    weatherController = controller;

try {
const weatherData = await getWeather(
    city.latitude,
    city.longitude,
    controller.signal
);

if (controller !== weatherController) {
    return;
}
loadingMessage.innerHTML = "";
dashboard.classList.remove("hidden");

searchInput.value = city.name;

selectedWeatherData = weatherData;
selectedCity = city;

localStorage.setItem("lastCity", JSON.stringify(city));

displayCurrentWeather(city, weatherData);
displayForecast(weatherData);
populateDaySelect(weatherData);
displayHourlyForecast(
    weatherData,
    daySelect.value
        );

} catch (error) {
    if (error.name === "AbortError") {
        return;
    }
    
    if (controller !== weatherController) {
         return;
    }

console.error("Weather error:", error);

showCityError(
    "Something went wrong",
    "We couldn't connect to the server (API error). Please try again in a few moments.",
    searchCity
);
}
}

//////////


function showCityError(
    title = "Something went wrong",
    message = "We couldn't connect to the server (API error). Please try again in a few moments.",
    retryAction = null
) {

    dashboard.classList.add("hidden");

    loadingMessage.innerHTML = `
        <div class="error-container">

            <div class="error-icon">
                <i class="ri-forbid-line"></i>
            </div>

            <h2>${title}</h2>

            <p>${message}</p>

            <button type="button" class="retry-btn">
                <i class="ri-refresh-line"></i>
                Retry
            </button>

        </div>
    `;

    const retryBtn = loadingMessage.querySelector(".retry-btn");

    retryBtn.addEventListener("click", () => {

    loadingMessage.innerHTML = "";

    // Restore the previous weather dashboard
    if (selectedWeatherData) {
        dashboard.classList.remove("hidden");
    }

    // Check whether the current input is still invalid
    const error = validateCityInput(searchInput.value);

    if (error) {
        showInputError("Invalid input", error);
        searchInput.focus();
        return;
    }

    // Retry the search if a retry action exists
    if (retryAction) {
        retryAction();
        return;
    }

    searchInput.focus();

});

}


/////////////////////////////////////////////////////
//کم کردن درخواست های کخ به ای بی ای داده میشه با کمک هوش مصنوعی
let searchTimeout;

searchInput.addEventListener("input", () => {

    const cityName = searchInput.value.trim();

    clearTimeout(searchTimeout);
    abortRequest(searchController);

    currentSuggestions = [];
    selectedSuggestionIndex = -1;

    suggestionsList.innerHTML = "";
    suggestionsList.style.display = "none";

    loadingMessage.innerHTML = "";

    if (cityName === "") {
    if (selectedWeatherData) {
        dashboard.classList.remove("hidden");
    }
    return;
}

    const error = validateCityInput(cityName);

    if (error) {
    showInputError("Invalid input", error);
    return;
}

    if (cityName.length < 2) {
        return;
    }

    searchTimeout = setTimeout(async () => {

        try {

            const cities = await fetchCitySuggestions(cityName);

            if (searchInput.value.trim() !== cityName) {
                return;
            }

            displaySuggestions(cities);

        } catch (error) {

    if (error.name === "AbortError") {
        return;
    }

    console.error("City search error:", error);

    if (searchInput.value.trim() !== cityName) {
        return;
    }

    suggestionsList.style.display = "none";
}

    }, 400);

});
//////////
async function searchCity() {
    clearTimeout(searchTimeout);
    abortRequest(searchController);
    const cityName = searchInput.value.trim();
    const error = validateCityInput(cityName);
if (error) {
    showCityError("Invalid city name", error);
    return;
}
loadingMessage.textContent = "Searching...";

try {
    const cities = await fetchCitySuggestions(cityName);
    
    if (searchInput.value.trim() !== cityName) {
        return;
    }
    

const exactMatch = cities.find(city =>
    city.name.toLowerCase() === cityName.toLowerCase()
);


if (!exactMatch) {
    showCityError(
        "City not found",
        "No exact city match found. Please select a city from the suggestions.",
        null,
        true
    );
    return;
}

await selectCity(exactMatch);

} catch (error) {
    if (error.name === "AbortError") {
        return;
    }
console.error("City search error:", error);
    showCityError(
        "Connection error","Unable to connect to the server. Please check your internet connection and try again.",
        searchCity
    );
}
}
/////
searchBtn.addEventListener("click", searchCity);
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
    formatPrecipitation(current.precipitation);

const weatherInfo = getWeatherInfo(current.weather_code);

weatherIconElement.innerHTML =
    `<img src="images/${weatherInfo.icon}" alt="${weatherInfo.description}">`;

console.log("daoly weather:",weatherData.daily);
}
/////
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

function createWeatherIcon(weatherInfo, className) {
    const icon = document.createElement("span");

    icon.classList.add(className);

    const img = document.createElement("img");
    img.src = `images/${weatherInfo.icon}`;
    img.alt = weatherInfo.description;

    icon.appendChild(img);

    return icon;
}

function createWeatherItem(className) {
    const item = document.createElement("div");
    item.classList.add(className);

    return item;
}
function refreshWeatherDisplay() {
    if (!selectedWeatherData) return;

    displayCurrentWeather(selectedCity, selectedWeatherData);
    displayForecast(selectedWeatherData);
    displayHourlyForecast(selectedWeatherData, daySelect.value);
}



function abortRequest(controller) {
    if (controller) {
        controller.abort();
    }
}

///
//فرمول از هوش مصنوعی
function formatTemperature(value) {
    if (units.temperature === "fahrenheit") {
        return `${Math.round(value * 9 / 5 + 32)}°F`;
    }

    return `${Math.round(value)}°C`;
}

function formatWind(value) {
    if (units.wind === "mph") {
        return `${Math.round(value * 0.621371)} mph`;
    }

    return `${Math.round(value)} km/h`;
}

function formatPrecipitation(value) {
    if (units.precipitation === "inch") {
        return `${(value / 25.4).toFixed(2)} in`;
    }

    return `${value} mm`;
}

function displayForecast(weatherData) {
    const daily = weatherData.daily;
    forecastList.innerHTML = "";
    daily.time.forEach((date, index) => {
        const dayName = new Date(date).toLocaleDateString("en-US", {
            weekday: "short"
        });
const weatherInfo = getWeatherInfo(daily.weather_code[index]);
const forecastItem = createWeatherItem("forecast-item");

forecastItem.innerHTML = `
    <span class="forecast-day">${dayName}</span>
    <span class="forecast-high">
        ${formatTemperature(daily.temperature_2m_max[index])}
    </span>
    <span class="forecast-low">
        ${formatTemperature(daily.temperature_2m_min[index])}
    </span>
`;

const icon = createWeatherIcon(weatherInfo, "forecast-icon");

forecastItem.querySelector(".forecast-day").after(icon);

        forecastList.appendChild(forecastItem);
    });
}

///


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
const hourlyItem = createWeatherItem("hourly-item");
        hourlyItem.innerHTML = `
    <span class="hourly-time">${hour}</span>
    <span class="hourly-temp">
        ${formatTemperature(hourly.temperature_2m[index])}
    </span>
`;

const icon = createWeatherIcon(weatherInfo, "hourly-icon");

hourlyItem.prepend(icon);

hourlyList.appendChild(hourlyItem);

        hourlyList.appendChild(hourlyItem);
    });
}
//////
function updateUnitMenu() {
    unitOptions.forEach(option => {
        const group = option.dataset.group;
        const value = option.dataset.value;

        option.classList.toggle(
            "active",
            units[group] === value
        );
    });
}

unitOptions.forEach(option => {
    option.addEventListener("click", () => {
        const group = option.dataset.group;
        const value = option.dataset.value;

        units[group] = value;

        localStorage.setItem(
            "weatherUnits",
            JSON.stringify(units)
        );

        updateUnitMenu();
        refreshWeatherDisplay();
    });
});

document.querySelector(".unit-switch-btn")
    .addEventListener("click", () => {

        const useImperial = units.temperature === "celsius";

        units = useImperial
            ? {
                temperature: "fahrenheit",
                wind: "mph",
                precipitation: "inch"
            }
            : {
                temperature: "celsius",
                wind: "kmh",
                precipitation: "mm"
            };

        localStorage.setItem(
            "weatherUnits",
            JSON.stringify(units)
        );

        updateUnitMenu();
        refreshWeatherDisplay();
    });

updateUnitMenu();
/////
window.addEventListener("offline", () => {
    showCityError(
        "You're offline",
        "Please check your internet connection and try again.",
        searchCity
    );
});
window.addEventListener("online", () => {
    loadingMessage.innerHTML = "";
});

const savedCity = localStorage.getItem("lastCity");

if (savedCity) {
    selectCity(JSON.parse(savedCity));
}

///////

function populateDaySelect(weatherData) {

    daySelect.innerHTML = "";

    weatherData.daily.time.forEach(date => {

        const option = document.createElement("option");

        option.value = date;

        option.textContent = new Date(date).toLocaleDateString(
            "en-US",
            { weekday: "long" }
        );

        daySelect.appendChild(option);

    });

    const today = weatherData.current.time.split("T")[0];

    daySelect.value = today;

    updateDayDropdown();
}


const dayDropdown = document.querySelector(".day-dropdown");
const dayDropdownBtn = document.querySelector(".day-dropdown-btn");
const dayDropdownMenu = document.querySelector(".day-dropdown-menu");
const selectedDayText = document.querySelector(".selected-day");


function updateDayDropdown() {

    dayDropdownMenu.innerHTML = "";

    Array.from(daySelect.options).forEach(option => {

        const dayOption = document.createElement("button");

        dayOption.type = "button";
        dayOption.classList.add("day-option");

        dayOption.innerHTML = `
            <span>${option.textContent}</span>
            <span class="day-check">✓</span>
        `;

        if (option.value === daySelect.value) {
            dayOption.classList.add("active");
        }

        dayOption.addEventListener("click", () => {

            daySelect.value = option.value;

            selectedDayText.textContent = option.textContent;

            dayDropdownMenu.querySelectorAll(".day-option")
                .forEach(item => item.classList.remove("active"));

            dayOption.classList.add("active");

            dayDropdown.classList.remove("open");

            dayDropdownBtn.setAttribute("aria-expanded", "false");

            displayHourlyForecast(
                selectedWeatherData,
                daySelect.value
            );

        });

        dayDropdownMenu.appendChild(dayOption);

    });

    const selectedOption = daySelect.selectedOptions[0];

    if (selectedOption) {
        selectedDayText.textContent = selectedOption.textContent;
    }
}


dayDropdownBtn.addEventListener("click", () => {

    const isOpen = dayDropdown.classList.toggle("open");

    dayDropdownBtn.setAttribute("aria-expanded", isOpen);

});


document.addEventListener("click", event => {

    if (!dayDropdown.contains(event.target)) {

        dayDropdown.classList.remove("open");

        dayDropdownBtn.setAttribute("aria-expanded", "false");

    }

});



function validateCityInput(value) {

    const city = value.trim();

    if (city === "") {
        return "Please enter a city name.";
    }

    if (/\d/.test(city)) {
        return "Please enter a city name, not numbers.";
    }

    const validCharacters =
        /^[\p{L}\p{M}]+(?:[\s.'’-]+[\p{L}\p{M}]+)*$/u;

    if (!validCharacters.test(city)) {
        return "Please enter a valid city name.";
    }

    return null;
}



