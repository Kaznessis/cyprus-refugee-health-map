from pathlib import Path
import pandas as pd
import numpy as np

# Project root = parent directory of scripts/
PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_PATH = PROJECT_ROOT / "data" / "raw" / "cyprus_refugee_health_mvp_cleaned.xlsx"
PROCESSED_PATH = PROJECT_ROOT / "data" / "processed" / "service_master_cleaned.csv"

def load_and_clean_data(filepath=RAW_PATH):
    df = pd.read_excel(filepath)


    #Standizing all column names (df.columns returns all column names)
    df.columns = (
        df.columns.astype(str)
        .str.strip()  #replaces spaces at the beginning and end
        .str.lower()  #converts to lowercase
        .str.replace(" ", "_")   #replaces spaces with underscores
        .str.replace(r"[^\w]", "", regex=True)   #removes punctuation and special characters
    )
    print(df.columns.tolist())

    #Replacing common missing values
    df = df.replace(["", "Unknown", "unknown", "NA", "N/A"], np.nan) #everything returned as NaN

    #Convert cordinates

    df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")  # error call sets values to NaN if conversion fails
    df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")

    #Remove rows without coordinates

    df = df.dropna(subset=["latitude", "longitude"])  # removes rows where either latitude or longitude is missing

    PROCESSED_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(PROCESSED_PATH, index=False)

    return df

if __name__ == "__main__":
    df = load_and_clean_data()
    print("Cleaned file saved to:", PROCESSED_PATH)
    print("Rows:", len(df))