export interface Car {
    id: number | string
    _id?: string
    brand: string
    model: string
    year: number
    price: number
    fuel: string
    image: string
    condition: "new" | "used"
    description: string;
    transmission: string;
    mileage: number;
    color: string;
    engine: string;
    driveType: string;
    features: string[];
    status: "available" | "sold"
}