const searchInput = document.querySelector(".search-input");
const searchBtn = document.querySelector(".search-btn");
const suggestionsList = document.querySelector(".suggestions-list");

const cityNameElement = document.querySelector(".weather-location h2");

const temperatureElement = document.querySelector(".weather-temperature h1");

const feelsLikeElement = document.querySelector(".detail-card:nth-child(1) h3");

const humidityElement = document.querySelector(".detail-card:nth-child(2) h3");

const windElement = document.querySelector(".detail-card:nth-child(3) h3");

const precipitationElement = document.querySelector(".detail-card:nth-child(4) h3");



async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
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

    if (cities.length === 0) {
        suggestionsList.style.display = "none";
        return;
    }

    cities.forEach(city => {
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


async function selectCity(city) {
    searchInput.value = city.name;
    suggestionsList.style.display = "none";

    try {
        const weatherData = await getWeather(
            city.latitude,
            city.longitude
        );

        displayCurrentWeather(city, weatherData);

        console.log("Weather data:", weatherData);

        

    } catch (error) {
        console.error("Weather error:", error);
    }
}
/////////////////////////////////////////////////////


let searchTimeout;

searchInput.addEventListener("input", () => {
    const cityName = searchInput.value.trim();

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



function displayCurrentWeather(city, weatherData) {

    const current = weatherData.current;

    cityNameElement.textContent = city.name;

    temperatureElement.textContent =
        `${Math.round(current.temperature_2m)}°`;

    feelsLikeElement.textContent =
        `${Math.round(current.apparent_temperature)}°`;

    humidityElement.textContent =
        `${current.relative_humidity_2m}%`;

    windElement.textContent =
        `${current.wind_speed_10m} km/h`;
        
    precipitationElement.textContent =
        `${current.precipitation} mm`;
}