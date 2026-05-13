const SHEET_NAME = "global_alumni";

function doGet(e) {
  return handleResponse(readAlumni());
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    const data = payload.data;

    switch (action) {
      case 'CREATE':
      case 'UPDATE':
        return handleResponse(upsertAlumnus(data));
      case 'DELETE':
        return handleResponse(deleteAlumnus(data.id));
      default:
        return handleResponse({ error: "Invalid action" }, true);
    }
  } catch (error) {
    return handleResponse({ error: error.message }, true);
  }
}

function handleResponse(response, isError = false) {
  // CORS support is handled naturally by Web App settings "Execute as me" and "Access: Anyone"
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "id", "name", "profilePhoto", "company", "role", "graduationYear",
      "branch", "country", "city", "lat", "lng", "linkedin",
      "isHidden", "location"
    ]);
  }
  return sheet;
}

function readAlumni() {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  const headers = data[0];
  const rows = data.slice(1);

  return rows.map(row => {
    let obj = {};
    headers.forEach((header, index) => {
      let val = row[index];
      if (header === 'isHidden') {
         val = (val === true || String(val).toLowerCase() === 'true');
      }
      obj[header] = val;
    });
    return obj;
  });
}

function upsertAlumnus(alumnus) {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  if (!alumnus.id || alumnus.id === '') {
    // Find the maximum existing numeric ID
    const ids = data.slice(1).map(row => parseInt(row[0])).filter(id => !isNaN(id));
    const nextId = ids.length > 0 ? Math.max(...ids) + 1 : 1;
    alumnus.id = String(nextId);
  }

  // Auto-extract coordinates if location is provided
  if (alumnus.location) {
    const coords = extractCoords(alumnus.location);
    if (coords) {
      alumnus.lat = coords.lat;
      alumnus.lng = coords.lng;
    } else {
      alumnus.lat = '';
      alumnus.lng = '';
    }
  }

  let rowIndex = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(alumnus.id)) {
      rowIndex = i + 1;
      break;
    }
  }

  const rowData = headers.map(header => {
    return alumnus[header] !== undefined ? alumnus[header] : '';
  });

  if (rowIndex > -1) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }

  return { success: true, id: alumnus.id, lat: alumnus.lat, lng: alumnus.lng };
}

function onEdit(e) {
  const sheet = e.source.getActiveSheet();
  if (sheet.getName() !== SHEET_NAME) return;

  const range = e.range;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const locationIndex = headers.indexOf('location') + 1;
  const latIndex = headers.indexOf('lat') + 1;
  const lngIndex = headers.indexOf('lng') + 1;

  if (range.getColumn() === locationIndex && range.getRow() > 1) {
    const locationUrl = range.getValue();
    const coords = extractCoords(locationUrl);
    
    if (coords) {
      sheet.getRange(range.getRow(), latIndex).setValue(coords.lat);
      sheet.getRange(range.getRow(), lngIndex).setValue(coords.lng);
    } else {
      sheet.getRange(range.getRow(), latIndex).clearContent();
      sheet.getRange(range.getRow(), lngIndex).clearContent();
    }
  }
}

function extractCoords(url) {
  if (!url || typeof url !== 'string') return null;
  const regex = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
  const match = url.match(regex);
  if (match && match.length >= 3) {
    return {
      lat: parseFloat(match[1]),
      lng: parseFloat(match[2])
    };
  }
  return null;
}

function deleteAlumnus(id) {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, deletedId: id };
    }
  }
  return { success: false, error: "Not found" };
}
