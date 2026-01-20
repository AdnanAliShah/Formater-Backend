import { Injectable } from '@nestjs/common';
import { Parser } from 'json2csv';
import csv from 'csvtojson';

@Injectable()
export class DataService {

  jsonToCsv(jsonData: any) {
    // Ensure jsonData is an array of objects
    let dataArray = jsonData;
    if (!Array.isArray(jsonData)) {
      // If it's a single object, wrap it in an array
      if (typeof jsonData === 'object' && jsonData !== null) {
        dataArray = [jsonData];
      } else {
        throw new Error('JSON data must be an object or array of objects');
      }
    }

    // Check if array is empty
    if (dataArray.length === 0) {
      throw new Error('JSON array cannot be empty');
    }

    const parser = new Parser();
    return parser.parse(dataArray);
  }

  async csvToJson(csvBuffer: Buffer) {
    const csvString = csvBuffer.toString();
    const result = await csv().fromString(csvString);
    if (!result || result.length === 0) {
      throw new Error('CSV file is empty or invalid');
    }
    return result;
  }

  jsonToTxt(jsonData: any) {
    if (!jsonData) {
      throw new Error('No data provided for TXT conversion');
    }
    return JSON.stringify(jsonData, null, 2);
  }
}
