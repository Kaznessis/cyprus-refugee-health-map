#building the map with the elements
from pathlib import Path
import pandas as pd
import folium
from folium import Element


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


def get_marker_groups(
        row,
        hospital_group,
        mental_health_group,
        government_group,
        ngo_group,
        reception_group,
        other_group):
    groups = []

    category = str(row.get("category", "")).lower()
    services = str(row.get("services", "")).lower()
    mental_health = str(row.get("mental_health_services", "")).lower()

    if "hospital" in category:
        groups.append(hospital_group)
    if "ngo" in category:
        groups.append(ngo_group)
    if "government" in category:
        groups.append(government_group)
    if "reception" in category:
        groups.append(reception_group)
    if "mental" in category or "mental" in services or mental_health in ["yes", "true", "1"]:
        groups.append(mental_health_group)
    if not groups:
        groups.append(other_group)

    return groups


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

    hospital_group = folium.FeatureGroup(name="Hospitals")
    ngo_group = folium.FeatureGroup(name="NGOs")
    mental_health_group = folium.FeatureGroup(name="Mental Health")
    government_group = folium.FeatureGroup(name="Government Services")
    reception_group = folium.FeatureGroup(name="Reception Centers")
    other_group = folium.FeatureGroup(name="Other Services")

    hospital_group.add_to(m)
    ngo_group.add_to(m)
    mental_health_group.add_to(m)
    government_group.add_to(m)
    reception_group.add_to(m)
    other_group.add_to(m)

    # commented out: marker_cluster = MarkerCluster().add_to(m)

    # Loop through each row in the cleaned data
    # row contains one service/location at a time

    search_items = []

    for _, row in df.iterrows():
        google_maps_url = f"https://www.google.com/maps/search/?api=1&query={row['latitude']},{row['longitude']}"
        # Defining the popup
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

        <br><br>

        <a href="{google_maps_url}" target="_blank">
        Get Directions
        </a>

        </div>
        """

        marker_groups = get_marker_groups(
            row,
            hospital_group,
            mental_health_group,
            government_group,
            ngo_group,
            reception_group,
            other_group
        )

        search_text = f"{row['name']} {row.get('city', '')} {row.get('organization', '')} {row.get('category', '')} {row.get('services', '')}"

        for marker_group in marker_groups:
            # Add one marker to each matching group for this row.
            # This lets one location appear under multiple layer toggles.
            popup = folium.Popup(popup_html, max_width=300)
            marker = folium.Marker(
                location=[row["latitude"], row["longitude"]],
                popup=popup,
                tooltip=f"{row['name']} - {row.get('city', '')}",
                icon=folium.Icon(
                    color=get_marker_color(row["category"]),
                    icon="info-sign"
                )
            ).add_to(marker_group)

            search_items.append({
                "marker_name": marker.get_name(),
                "group_name": marker_group.get_name(),
                "search_text": search_text.lower()
            })

    # Ensure output directory exists
    # exist_ok=True means Python will not crash if the folder already exists
    OUTPUT_PATH.parent.mkdir(exist_ok=True)

    folium.LayerControl(collapsed=False).add_to(m)

    # Add custom search box
    search_js_items = ",\n".join(
        [
            f"{{ marker: {item['marker_name']}, group: {item['group_name']}, text: {item['search_text']!r} }}"
            for item in search_items
        ]
    )

    search_html = f"""
    <div id="custom-search-box" style="
        position: fixed;
        top: 10px;
        left: 50px;
        z-index: 9999;
        background: white;
        padding: 8px;
        border: 2px solid #999;
        border-radius: 4px;
        font-family: Arial;
    ">
        <input
            id="custom-search-input"
            type="text"
            placeholder="Search visible services..."
            style="width: 220px; padding: 6px;"
        >
    </div>
    """

    search_script = f"""
    window.addEventListener("load", function() {{

        var searchItems = [
        {search_js_items}
        ];

        var activeSearchQuery = "";

        function applySearchFilter() {{
            var query = activeSearchQuery.toLowerCase().trim();

            for (var i = 0; i < searchItems.length; i++) {{
                var item = searchItems[i];
                var textMatches = query === "" || item.text.includes(query);

                if (textMatches) {{
                    if (!item.group.hasLayer(item.marker)) {{
                        item.marker.addTo(item.group);
                    }}
                }} else {{
                    if (item.group.hasLayer(item.marker)) {{
                        item.group.removeLayer(item.marker);
                    }}
                }}
            }}
        }}

        document.getElementById("custom-search-input").addEventListener("keydown", function(event) {{
            if (event.key !== "Enter") {{
                return;
            }}

            activeSearchQuery = this.value;
            applySearchFilter();
        }});

        {m.get_name()}.on("overlayadd", function() {{
            applySearchFilter();
        }});

        {m.get_name()}.on("overlayremove", function() {{
            applySearchFilter();
        }});

    }});
    """

    m.get_root().html.add_child(Element(search_html))
    m.get_root().script.add_child(Element(search_script))

    # Save map as an HTML
    m.save(OUTPUT_PATH)

    # Print the final saved location
    print(f"Map saved to: {OUTPUT_PATH}")


# This block only runs when you execute this file directly
# It will not run if this file is imported by another Python file
if __name__ == "__main__":
    build_map()
