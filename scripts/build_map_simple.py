from pathlib import Path
from unicodedata import category

import pandas as pd
import folium
from folium.plugins import MarkerCluster, Search


# Find the main project folder
# __file__ is the path to this script: scripts/build_map_simple.py
# .resolve() converts into a full absolute path
# .parent gets the scripts/ the folder
# .parent again gets the project root folder
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Path to the cleaned CSV file created via clean_data.py
INPUT_PATH = PROJECT_ROOT / "data" / "processed" / "service_master_cleaned.csv"

# Path where the finished interactive map HTML file will be saved
OUTPUT_PATH = PROJECT_ROOT / "outputs" / "cyprus_health_map.html"

def get_marker_color(category):
    color = {
        "Public Hospital": "red",
        "Private Hospital": "blue",
        "NGO": "green",
        "Humanitarian NGO": "green",
        "UN Agency": "purple",
        "Government Office": "orange",
        "Reception Center": "black"
    }

    return color.get(category, "gray")


def build_map():
    # Read the cleaned CSV file into a pandas DataFrame
    # A DataFrame is like a spreadsheet/table inside of Python
    df = pd.read_csv(INPUT_PATH)


    # Create a Folium map centered roughly on Cyprus
    # location uses [latitude, longitude]
    # zoom_start controls how zoomed in the map is when it first opens
    m = folium.Map(
        location=[35.0, 33.0],
        zoom_start=8
    )


    marker_cluster = MarkerCluster().add_to(m)

    # Loop through each row in the cleaned data
    # row contains one service/location at a time


    for _, row in df.iterrows():

        #Defining the popup
        popup_html = f"""
        <div style="width:250px; font-family:Arial;">

        <h4>{row['name']}</h4>

        <b>Category:</b> {row['category']}<br>
        <b>Services:</b> {row['services']}<br><br>

        <b>Address:</b><br>
        {row['address']}<br><br>

        <b>Languages:</b> {row['languages']}<br>
        <b>Cost:</b> {row['cost_type']}<br>
        <b>Hours:</b> {row['hours_type']}<br>

        <b>Emergency:</b> {row['emergency_services']}<br>
        <b>Refugee Specific:</b> {row['refugee_specific_service']}<br><br>

        <b>Phone:</b> {row['phone']}<br>

        <a href="{row['website']}" target="_blank">
        Visit Website
        </a>

        </div>
        """
        popup = folium.Popup(popup_html, max_width=300)
        # Add one marker to the map for this row
        # The marker location comes from the latitude and longitude
        # The popup shows the service name when some clicks it
        folium.Marker(
            location=[row["latitude"], row["longitude"]],
            popup=popup,
            icon=folium.Icon(
                color=get_marker_color(row["category"]),
                icon="info-sign"
             )
        ).add_to(marker_cluster)

    # Ensure output directory exists
    # exist_ok=True means Python will not crash if the folder already exists
    OUTPUT_PATH.parent.mkdir(exist_ok=True)

    # Save map as an HTML
    m.save(OUTPUT_PATH)



    # Print the final saved location
    print(f"Map saved to: {OUTPUT_PATH}")


# This block only runs when you execute this file directly
# It will not run if this file is imported by another Python file
if __name__ == "__main__":
    build_map()