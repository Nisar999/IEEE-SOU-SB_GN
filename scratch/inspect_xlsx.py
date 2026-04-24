import pandas as pd
import os

files = [
    r'D:\Code_yees\IEEE SOU SB Global Connect\alumni_for_globe.xlsx',
    r'D:\Code_yees\IEEE SOU SB Global Connect\data.xlsx',
    r'D:\Code_yees\IEEE SOU SB Global Connect\fixed_full_dataset.xlsx'
]

for f in files:
    print(f"--- {os.path.basename(f)} ---")
    try:
        df = pd.read_excel(f, nrows=5)
        print("Columns:", df.columns.tolist())
        print("First 2 rows:")
        print(df.head(2).to_dict(orient='records'))
    except Exception as e:
        print(f"Error reading {f}: {e}")
    print("\n")
