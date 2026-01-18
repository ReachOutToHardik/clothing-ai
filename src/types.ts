
export interface Transcription {
  text: string;
  isModel: boolean;
  timestamp: number;
}

export interface FashionFeedback {
  category: 'Style' | 'Fit' | 'Color' | 'Accessories';
  suggestion: string;
}
