const searchForm = document.querySelector('.search-form');
const buttons = document.querySelectorAll('.pill');

buttons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        buttons.forEach((b) => b.classList.remove("active"));

        const city = btn.innerText;
        weatherData(city);
        btn.classList.add("active");
    });
});

function syncActivePill(cityName) {
  const Buttons = document.querySelectorAll(".pill");
  const normalizedCity = cityName.trim().toLowerCase();

  Buttons.forEach((btn) => {
    const btnCity = btn.innerText.trim().toLowerCase();

    // Matches exact name OR aliases like "Delhi" -> "New Delhi" / "Bangalore" -> "Bengaluru"
    const isMatch =
      btnCity === normalizedCity ||
      (btnCity === "new delhi" && normalizedCity === "delhi") ||
      (btnCity === "bengaluru" && normalizedCity === "bangalore");

    btn.classList.toggle("active", isMatch);
  });
}

searchForm.addEventListener('submit', async (e) => {
    
    e.preventDefault();

    const searchInput = document.querySelector('#search-input').value.trim();

    if(!searchInput || typeof searchInput != 'string') {
        alert("Invalid City or Location");
        return;
    }

    weatherData(searchInput);
});

async function weatherData(searchInput) {

    // first API call
    const firstResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${searchInput}&count=1&language=en&format=json`);
    const firstData = await firstResponse.json();

    if (!firstData.results || firstData.results.length === 0) {
        alert(`City "${searchInput}" not found. Please try another city.`);
        return;
    }

    const latitude = firstData.results[0].latitude;
    const longitude = firstData.results[0].longitude;
    syncActivePill(firstData.results[0].name);

    // second API call
    const secondResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=5&timezone=auto`);
    const secondData = await secondResponse.json();

    const city = document.querySelector('.city');
    city.innerText = `${firstData.results[0].name}, ${firstData.results[0].admin1}`;

    const rawDate = secondData.current.time;
    formatDateAndTime(rawDate);

    temperatureBlock(secondData);
    sunriseAndSunset(secondData);
    humidity(secondData);
    windSpeed(secondData);
    visibilityBlock(secondData);
    nextFiveDaysOutlook(secondData);
}

function formatDateAndTime(rawDate) {
    const dateObj = new Date(rawDate);

    // 1. Date: "31 Dec 2026"
    const formattedDate = dateObj.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
    });

    // 2. Day: "Thursday"
    const dayName = dateObj.toLocaleDateString("en-US", { 
    weekday: "long" 
    });

    // 3. Time: "4:40 PM IST"
    const time = dateObj.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
    timeZoneName: "short"
    }).toUpperCase(); // Ensures "am/pm" becomes uppercase "AM/PM"

    const timestamp = document.querySelector('.timestamp');
    timestamp.innerText = `${dayName}, ${formattedDate} • ${time}`;
}

function temperatureBlock(secondData) {

    const temperature = document.querySelector('.hero-temp');
    const weatherCondition = document.querySelector('.condition-title');
    const feelsLike = document.querySelector('.feels-like');

    temperature.innerText = `${secondData.current.temperature_2m}°`;
    weatherCondition.innerText = getWeatherInfo(secondData.current.weather_code).label;

    let high = Math.round(secondData.daily.temperature_2m_max[0]);
    let low = Math.round(secondData.daily.temperature_2m_min[0]); 

    feelsLike.innerText = `Feels like ${Math.round(secondData.current.apparent_temperature)}° • H: ${high}° L: ${low}°`;
}

function timeFormat(rawDate) {
    const dateObj = new Date(rawDate);

    const time = dateObj.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
    }).toUpperCase();

    return time;
}

function sunriseAndSunset(secondData) {

    const sunriseDate = new Date(secondData.daily.sunrise[0]);
    const sunsetDate = new Date(secondData.daily.sunset[0]);

    const sunrise = document.querySelector('#sunrise-time');
    const sunset = document.querySelector('#sunset-time');

    sunrise.innerText = timeFormat(secondData.daily.sunrise[0]);
    sunset.innerText = timeFormat(secondData.daily.sunset[0]);

    // Difference in milisecond -> convert to total minutes
    const diffMs = sunsetDate - sunriseDate;
    const totalMinutes = Math.floor(diffMs / 1000 / 60);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    const daylight = document.querySelector('.card-pill');
    daylight.innerText = `${hours}h ${minutes}m daylight`;

    const currentDate = new Date(secondData.current.time);
    let progress = (currentDate - sunriseDate) / (sunsetDate - sunriseDate);
    progress = Math.max(0, Math.min(1, progress));

    const angle = -180 + progress * 180;
    const sunMarker = document.querySelector(".sun-marker");
    sunMarker.style.transform = `translate(-50%, -50%) rotate(${angle}deg) translate(90px) rotate(${-angle}deg)`;

    const isNight = currentDate < sunriseDate || currentDate > sunsetDate;
    sunMarker.style.opacity = isNight ? "0.4" : "1"
}

function humidity(secondData) {
    const humid = secondData.current.relative_humidity_2m;
    const dewPoint = Math.round(secondData.current.dew_point_2m);

    const humidityBlock = document.querySelector('.humidity');
    humidityBlock.innerHTML = `${humid}<span class="unit-small">%</span>`;

    const dewPointBlock = document.querySelector('.metric-note');
    dewPointBlock.innerText = `Dew point is ${dewPoint}°C right now`;

    const progressFill = document.querySelector('.progress-fill');
    progressFill.style.width = `${humid}%`;

    const statusTag = document.querySelector('.status-tag');

    progressFill.classList.remove("low", "optimal", "moderate", "high");
    statusTag.classList.remove("low", "optimal", "moderate", "high");

    if(humid < 30) {
        progressFill.classList.add("low");
        statusTag.innerText = 'Dry';
        statusTag.classList.add("low");
    }
    else if(humid >= 30 && humid <= 60) {
        progressFill.classList.add("optimal");
        statusTag.innerText = 'Optimal';
        statusTag.classList.add("optimal");
    }
    else if(humid >= 61 && humid <= 75) {
        progressFill.classList.add("moderate");
        statusTag.innerText = 'Humid';
        statusTag.classList.add("moderate");
    }
    else if(humid > 75) {
        progressFill.classList.add("high");
        statusTag.innerText = 'Very High';
        statusTag.classList.add("high");
    }

}

function windSpeed(secondData) {
    const windSpeedKmph = secondData.current.wind_speed_10m;
    const windDirectionDeg = secondData.current.wind_direction_10m;
    const windGustSpeed = secondData.current.wind_gusts_10m;
    
    const windDirection = document.querySelector('#windDirection');
    const windSpeed = document.querySelector('.windSpeed');

    windSpeed.innerHTML = `${windSpeedKmph} <span class="unit-small">km/h</span>`;
    windDirection.innerText = `${getWindDirection(windDirectionDeg)} • ${windDirectionDeg}°`;

    const windGustBar = document.querySelector(".wind-bar");
    windGustBar.innerHTML = `
          <span id="windLabel">${getWindLabel(windSpeedKmph)}</span>
          <span >Gusts ${windGustSpeed} km/h</span>
    `;

    const windDescription = document.querySelector('#windDescription');
    windDescription.innerText = `${getWindDescription(windSpeedKmph)}`;
}

function getWindLabel(speed) {
  if (speed <= 5) return "Calm";
  if (speed <= 11) return "Light Breeze";   // Catches 5.1 through 11.9!
  if (speed <= 19) return "Gentle Breeze";
  if (speed <= 28) return "Moderate Breeze";
  if (speed <= 38) return "Fresh Breeze";
  if (speed <= 61) return "Strong Wind";
  return "Gale Alert";
}

function getWindDescription(speed) {
  if (speed <= 5) return "Still air with minimal movement";
  if (speed <= 11) return "Gentle breeze felt outdoors";
  if (speed <= 19) return "Light leaves and twigs moving";
  if (speed <= 28) return "Moderate breeze raising dust";
  if (speed <= 38) return "Fresh wind swaying small trees";
  if (speed <= 61) return "Strong winds—use caution outside";
  return "Severe gale winds—stay indoors";
}


function getWindDirection(deg) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(deg / 45) % 8;
  return directions[index]; // 315 / 45 = 7 -> "NW"
}

function visibilityBlock(secondData) {

    const visMeters = secondData.current.visibility; // e.g. 3000
    const visKmNum = visMeters / 1000;               // 3
    const visKmText = visKmNum.toFixed(1);

    const visibility = document.querySelector('#visibility');
    const visibilityStatus = document.querySelector('#visibility-status');
    const visibilityDescription = document.querySelector('#visibility-description');
    const visibilityDots = document.querySelectorAll('.v-dot');

    visibility.innerHTML = `${visKmText} <span class="unit-small">km</span>`;

    let stateClass = "good";
    if (visKmNum >= 8) {
        stateClass = "good";
        visibilityStatus.innerText = "Clear";
        visibilityStatus.className = "status-tag optimal";
        visibilityDescription.innerText = `Unobstructed view up to ${visKmText} km`;
    } 
    else if (visKmNum >= 4) {
        stateClass = "moderate";
        visibilityStatus.innerText = "Haze";
        visibilityStatus.className = "status-tag moderate";
        visibilityDescription.innerText = `Moderate haze — visible up to ${visKmText} km`;
    } 
    else {
        stateClass = "poor";
        visibilityStatus.innerText = "Low";
        visibilityStatus.className = "status-tag high";
        visibilityDescription.innerText = `Low visibility (${visKmText} km) — fog or mist`;
    }

    const activeCount = Math.min(5, Math.max(1, Math.ceil(visKmNum / 2)));

    visibilityDots.forEach((dot, index) => {
        dot.classList.remove("filled", "good", "moderate", "poor");
        if (index < activeCount) {
        dot.classList.add(stateClass);
        }
    });
}

function getWeatherInfo(code) {
  const weatherMap = {
    0:  { label: "Clear Sky",      icon: "☀️" },
    1:  { label: "Mainly Clear",   icon: "🌤️" },
    2:  { label: "Partly Cloudy",  icon: "⛅" },
    3:  { label: "Overcast",       icon: "☁️" },
    45: { label: "Foggy",          icon: "🌫️" },
    48: { label: "Rime Fog",       icon: "🌫️" },
    51: { label: "Light Drizzle",  icon: "🌦️" },
    53: { label: "Drizzle",        icon: "🌦️" },
    55: { label: "Heavy Drizzle",  icon: "🌧️" },
    61: { label: "Light Rain",     icon: "🌧️" },
    63: { label: "Moderate Rain",  icon: "🌧️" },
    65: { label: "Heavy Rain",     icon: "⛈️" },
    71: { label: "Light Snow",     icon: "❄️" },
    73: { label: "Snow",           icon: "❄️" },
    75: { label: "Heavy Snow",     icon: "❄️" },
    80: { label: "Rain Showers",   icon: "🌦️" },
    81: { label: "Showers",        icon: "🌧️" },
    82: { label: "Heavy Showers",  icon: "⛈️" },
    95: { label: "Thunderstorm",   icon: "⛈️" }
  };

  return weatherMap[code] || { label: "Clear Sky", icon: "☀️" };
}

function nextFiveDaysOutlook(secondData) {

    const maxTempretures = secondData.daily.temperature_2m_max;
    const minTempretures = secondData.daily.temperature_2m_min;
    const fiveDates = secondData.daily.time;
    const weatherCodes = secondData.daily.weather_code;

    const forecastItems = document.querySelectorAll('.forecast-item');

    forecastItems.forEach((item, index) => {
        const dayEl = item.querySelector(".day");
        const iconEl = item.querySelector(".f-icon");
        const descEl = item.querySelector(".f-desc");
        const tempsEl = item.querySelector(".f-temps");

        const curr_max = maxTempretures[index];
        const curr_min = minTempretures[index];
        const curr_date = fiveDates[index];

        // Day
        if(index === 0) {
            dayEl.innerText = "Today";
        }
        else {
            dayEl.innerText = getDayName(curr_date);
        }

        // Icon & Label
        const tempData = getWeatherInfo(weatherCodes[index]);
        iconEl.innerText = tempData.icon;
        descEl.innerText = tempData.label;

        // Tempreture
        tempsEl.innerHTML = `<strong>${Math.round(curr_max)}°</strong> / ${Math.round(curr_min)}°`;
    })
}

function getDayName(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

weatherData('Dehradun');