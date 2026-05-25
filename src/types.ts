export interface Room {
  id: string;
  numberName: string;
  highlight: string;
  image: string;
  tags: string[];
  description?: string;
  isSpecial?: boolean;
}

export interface Attraction {
  name: string;
  distance: string;
  description: string;
}

export interface Testimonial {
  id: string;
  stars: number;
  quote: string;
  guestName: string;
  occasion: string;
}

export interface InquiryFormInput {
  name: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  occasion: string;
  specialRequests: string;
}

export interface Amenity {
  name: string;
  category: 'included' | 'request' | 'game';
}
