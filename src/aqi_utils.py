"""CPCB (India) National AQI computation for PM2.5 and PM10.

Breakpoints follow the CPCB National Air Quality Index (24-hour averages, ug/m3).
Each sub-index range is checked by its upper bound only, so every concentration
maps to exactly one range (no gaps between e.g. 30 and 31).
"""
import numpy as np
import pandas as pd

# (C_low, C_high, I_low, I_high)
BREAKPOINTS = {
    "pm25": [(0, 30, 0, 50), (30, 60, 50, 100), (60, 90, 100, 200),
             (90, 120, 200, 300), (120, 250, 300, 400), (250, 500, 400, 500)],
    "pm10": [(0, 50, 0, 50), (50, 100, 50, 100), (100, 250, 100, 200),
             (250, 350, 200, 300), (350, 430, 300, 400), (430, 600, 400, 500)],
}

# CPCB categories in order of severity, with the upper AQI bound of each.
CATEGORIES = ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"]
CATEGORY_UPPER = [50, 100, 200, 300, 400, np.inf]


def sub_index(conc, pollutant):
    """Linear interpolation of Eq. (1) for one pollutant concentration."""
    if pd.isna(conc) or conc < 0:
        return np.nan
    for c_lo, c_hi, i_lo, i_hi in BREAKPOINTS[pollutant]:
        if conc <= c_hi:
            return (i_hi - i_lo) / (c_hi - c_lo) * (conc - c_lo) + i_lo
    return 500.0  # above the last breakpoint: cap at the maximum index


def compute_aqi(pm25, pm10):
    """AQI = max of the PM2.5 and PM10 sub-indices (NaN if either is missing)."""
    s25 = np.array([sub_index(c, "pm25") for c in np.atleast_1d(pm25)])
    s10 = np.array([sub_index(c, "pm10") for c in np.atleast_1d(pm10)])
    return np.maximum(s25, s10)


def aqi_category(aqi):
    """Map an AQI value to its CPCB category; NaN stays NaN (never 'Severe')."""
    if pd.isna(aqi):
        return np.nan
    for name, upper in zip(CATEGORIES, CATEGORY_UPPER):
        if aqi <= upper:
            return name
