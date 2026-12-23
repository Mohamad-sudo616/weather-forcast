const searchInput = document.querySelector(".search-input");
const searchBtn = document.querySelector(".search-btn");
const suggestionsList = document.querySelector(".suggestions-list");

async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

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
    console.log("1. City selected:", city);

    searchInput.value = city.name;
    suggestionsList.style.display = "none";

    try {
        console.log("2. Sending weather request...");

        const weatherData = await getWeather(
            city.latitude,
            city.longitude
        );

        console.log("3. Weather received!");
        console.log(weatherData);

        console.log("Temperature:", weatherData.current.temperature_2m);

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