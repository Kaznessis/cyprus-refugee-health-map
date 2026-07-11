from pathlib import Path
import pandas as pd
import folium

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

    # Loop through each row in the cleaned data
    # row contains one service/location at a time

    for _, row in df.iterrows():
        # Defining the popup
        popup_text = f"""
            <b>Name:</b> {row['name']}<br><br>
            <b>Address:</b> {row['address']}
            """
        # Add one marker to the map for this row
        # The marker location comes from the latitude and longitude
        # The popup shows the service name when some clicks it
        folium.Marker(
            location=[row["latitude"], row["longitude"]],
            popup=popup_text
        ).add_to(m)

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