/**
 * Sunrise/sunset/solar-noon calculation for a given date and location, using
 * the standard NOAA solar position formulas (public domain, derived from
 * Meeus' "Astronomical Algorithms"). Longitude follows the usual GPS
 * convention: negative is west, positive is east.
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// Zenith angles used to bound "daylight": actual sunrise/sunset accounts for
// atmospheric refraction and the sun's apparent radius; civil twilight (used
// for dawn/dusk) is the standard 6-degrees-below-horizon definition.
const ZENITH_SUNRISE_SUNSET = 90.833;
const ZENITH_CIVIL_TWILIGHT = 96;

function julianDayAtNoonUTC(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + 0.5;
}

function geomMeanLongSun(t: number): number {
  return (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
}

function geomMeanAnomalySun(t: number): number {
  return 357.52911 + t * (35999.05029 - 0.0001537 * t);
}

function eccentricityEarthOrbit(t: number): number {
  return 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
}

function sunEqOfCenter(t: number): number {
  const m = geomMeanAnomalySun(t) * DEG_TO_RAD;
  return (
    Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289
  );
}

function sunApparentLong(t: number): number {
  const trueLong = geomMeanLongSun(t) + sunEqOfCenter(t);
  return trueLong - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * DEG_TO_RAD);
}

function obliquityCorrection(t: number): number {
  const meanObliquity = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  return meanObliquity + 0.00256 * Math.cos((125.04 - 1934.136 * t) * DEG_TO_RAD);
}

function sunDeclination(t: number): number {
  const sint = Math.sin(obliquityCorrection(t) * DEG_TO_RAD) * Math.sin(sunApparentLong(t) * DEG_TO_RAD);
  return Math.asin(sint) * RAD_TO_DEG;
}

function equationOfTimeMinutes(t: number): number {
  const epsilon = obliquityCorrection(t) * DEG_TO_RAD;
  const l0 = geomMeanLongSun(t) * DEG_TO_RAD;
  const e = eccentricityEarthOrbit(t);
  const m = geomMeanAnomalySun(t) * DEG_TO_RAD;

  const y = Math.tan(epsilon / 2) ** 2;

  const etime =
    y * Math.sin(2 * l0) -
    2 * e * Math.sin(m) +
    4 * e * y * Math.sin(m) * Math.cos(2 * l0) -
    0.5 * y * y * Math.sin(4 * l0) -
    1.25 * e * e * Math.sin(2 * m);

  return etime * RAD_TO_DEG * 4;
}

/** Half day length in minutes at the given latitude/declination/zenith - null if the sun never crosses that zenith that day (polar day/night). */
function hourAngleMinutes(latitude: number, declination: number, zenith: number): number | null {
  const latRad = latitude * DEG_TO_RAD;
  const decRad = declination * DEG_TO_RAD;
  const cosH =
    Math.cos(zenith * DEG_TO_RAD) / (Math.cos(latRad) * Math.cos(decRad)) - Math.tan(latRad) * Math.tan(decRad);
  if (cosH < -1 || cosH > 1) return null;
  return Math.acos(cosH) * RAD_TO_DEG * 4;
}

export type SolarTimes = {
  dawn: Date;
  sunrise: Date;
  solarNoon: Date;
  sunset: Date;
  dusk: Date;
};

/** Computes solar events for the local calendar date of `date` at the given location. Returns null only for polar day/night latitudes (never in practice for this app). */
export function computeSolarTimes(date: Date, latitude: number, longitude: number): SolarTimes | null {
  const jd = julianDayAtNoonUTC(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const t = (jd - 2451545) / 36525;

  const eqTime = equationOfTimeMinutes(t);
  const declination = sunDeclination(t);
  const solarNoonUTCMinutes = 720 - 4 * longitude - eqTime;

  const dayHalfMinutes = hourAngleMinutes(latitude, declination, ZENITH_SUNRISE_SUNSET);
  const twilightHalfMinutes = hourAngleMinutes(latitude, declination, ZENITH_CIVIL_TWILIGHT);
  if (dayHalfMinutes === null || twilightHalfMinutes === null) return null;

  const dayStart = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const atMinutes = (minutes: number) => new Date(dayStart + minutes * 60000);

  return {
    dawn: atMinutes(solarNoonUTCMinutes - twilightHalfMinutes),
    sunrise: atMinutes(solarNoonUTCMinutes - dayHalfMinutes),
    solarNoon: atMinutes(solarNoonUTCMinutes),
    sunset: atMinutes(solarNoonUTCMinutes + dayHalfMinutes),
    dusk: atMinutes(solarNoonUTCMinutes + twilightHalfMinutes),
  };
}
