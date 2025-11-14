export interface Medication {
  name: string;
  times: string[];
}

export interface ElderlyData {
  name: string;
  conditions: string;
  medications: Medication[];
  relativeName: string;
  relativeContact: string;
}

export interface Transcription {
  speaker: 'user' | 'model';
  text: string;
}