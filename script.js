
const API_KEY = "3098291c88f9d21c4237347b11cbe3d9"; // Replace with your OpenWeatherMap API key\\

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const loading = document.getElementById("loading");
const errorBox = document.getElementById("error");
const weatherContent = document.getElementById("weatherContent");

// Search when Enter is pressed
cityInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        getWeather();
    }
});

// Fetch weather information
async function getWeather() {

    const city = cityInput.value.trim();

    if (!city) {
        showError("Please enter a city name.");
        return;
    }

    loading.classList.remove("hidden");
    errorBox.classList.add("hidden");
    weatherContent.classList.add("hidden");
    searchBtn.disabled = true;

    try {
        const currentURL =
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        const forecastURL =
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        const [currentResponse, forecastResponse] =
            await Promise.all([
                fetch(currentURL),
                fetch(forecastURL)
            ]);

        if (currentResponse.status === 401 ||
            forecastResponse.status === 401) {
            throw new Error("Invalid API key. Please check your API key.");
        }

        if (currentResponse.status === 404) {
            throw new Error("City not found. Please enter a valid city.");
        }

        if (!currentResponse.ok || !forecastResponse.ok) {
            throw new Error("Weather service unavailable. Try again.");
        }

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        displayWeather(currentData);
        displayForecast(forecastData);

        weatherContent.classList.remove("hidden");

    } catch (error) {

        showError(error.message ||
            "Something went wrong. Check your internet connection.");

    } finally {

        loading.classList.add("hidden");
        searchBtn.disabled = false;
    }
}

// Display current weather
function displayWeather(data) {

    document.getElementById("cityName").textContent =
        `${data.name}, ${data.sys.country}`;

    document.getElementById("currentDate").textContent =
        new Date().toLocaleString();

    document.getElementById("temperature").textContent =
        `${Math.round(data.main.temp)}°C`;

    document.getElementById("description").textContent =
        data.weather[0].description;

    document.getElementById("humidity").textContent =
        `${data.main.humidity}%`;

    document.getElementById("wind").textContent =
        `${(data.wind.speed * 3.6).toFixed(1)} km/h`;

    document.getElementById("pressure").textContent =
        `${data.main.pressure} hPa`;

    document.getElementById("visibility").textContent =
        `${(data.visibility / 1000).toFixed(1)} km`;

    const icon = data.weather[0].icon;

    document.getElementById("weatherIcon").src =
        `https://openweathermap.org/img/wn/${icon}@2x.png`;

    document.getElementById("weatherIcon").alt =
        data.weather[0].description;

    changeBackground(data);
}

// Dynamic background
function changeBackground(data) {

    const body = document.body;

    body.classList.remove(
        "sunny", "rainy", "cloudy", "night"
    );

    const condition = data.weather[0].main.toLowerCase();

    const isNight = data.dt < data.sys.sunrise ||
                    data.dt > data.sys.sunset;

    if (isNight) {
        body.classList.add("night");
    } else if (condition === "clear") {
        body.classList.add("sunny");
    } else if (
        condition === "rain" ||
        condition === "drizzle" ||
        condition === "thunderstorm"
    ) {
        body.classList.add("rainy");
    } else {
        body.classList.add("cloudy");
    }
}

// Display 5-day forecast
function displayForecast(data) {

    const forecastContainer =
        document.getElementById("forecast");

    forecastContainer.innerHTML = "";

    const dailyData = {};

    // Group forecast into days
    data.list.forEach(item => {

        const date = item.dt_txt.split(" ")[0];

        if (!dailyData[date]) {
            dailyData[date] = [];
        }

        dailyData[date].push(item);
    });

    const days = Object.values(dailyData).slice(0, 5);

    const cards = days.map(day => {

        // Select forecast closest to noon
        const midday = day.reduce((best, item) => {

            const hour = Number(item.dt_txt.split(" ")[1].slice(0, 2));

            const bestHour = Number(
                best.dt_txt.split(" ")[1].slice(0, 2)
            );

            return Math.abs(hour - 12) <
                   Math.abs(bestHour - 12) ? item : best;

        });

        const date = new Date(midday.dt * 1000);

        const dayName = date.toLocaleDateString(
            "en-US", { weekday: "short" }
        );

        const icon = midday.weather[0].icon;

        const minTemp = Math.round(
            Math.min(...day.map(item => item.main.temp_min))
        );

        const maxTemp = Math.round(
            Math.max(...day.map(item => item.main.temp_max))
        );

        return `
            <div class="forecast-card">
                <h3>${dayName}</h3>

                <img
                    src="https://openweathermap.org/img/wn/${icon}@2x.png"
                    alt="${midday.weather[0].description}"
                >

                <p>${midday.weather[0].main}</p>

                <h3>${maxTemp}° / ${minTemp}°</h3>
            </div>
        `;
    });

    forecastContainer.innerHTML = cards.join("");
}

// Error handling
function showError(message) {

    errorBox.textContent = message;

    errorBox.classList.remove("hidden");

    weatherContent.classList.add("hidden");
}
