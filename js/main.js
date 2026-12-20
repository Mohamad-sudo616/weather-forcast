
async function getCities(cityName) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=en&format=json`;

    const response = await fetch(url);
    const data = await response.json();

    return data.results || [];
}


async function getWeather(latitude, longitude) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    const response = await fetch(url);
    const data = await response.json();

    return data;
}


async function searchWeather(cityName) {
    try {
        // 1. Search for the city
        const cities = await getCities(cityName);

        if (cities.length === 0) {
            console.log("City not found!");
            return;
        }

        // 2. Select the first matching city
        const city = cities[0];

        console.log("City information:", city);

        // 3. Get weather using coordinates
        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        // 4. Display weather information
        console.log("Weather for:", city.name);
        console.log("Temperature:", weather.current.temperature_2m);
        console.log("Humidity:", weather.current.relative_humidity_2m);
        console.log("Feels like:", weather.current.apparent_temperature);

    } catch (error) {
        console.error("Something went wrong:", error);
    }
}


// Test
searchWeather("Paris");
