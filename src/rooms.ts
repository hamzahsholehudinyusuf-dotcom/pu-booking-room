export type Category = "Building A" | "Building B";
export type Room = {
  id: string;
  name: string;
  category: Category;
  floor: string;
  capacity: number; // 0 = belum terdata
  facilities: string[];
  maintenance?: boolean;
  presetBooked?: boolean;
};

// Sumber: Group5_Field_Data_Workbook_Revised.xlsx, sheet Room_Inventory (51 ruangan)
export const rooms: Room[] = [
  {
    "id": "A420",
    "name": "A420",
    "category": "Building A",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "A421",
    "name": "A421",
    "category": "Building A",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "A424",
    "name": "A424",
    "category": "Building A",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "A428",
    "name": "A428 (Lab Accounting)",
    "category": "Building A",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "A429",
    "name": "A429 (MMTek Classroom)",
    "category": "Building A",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "LabA209",
    "name": "LabA209",
    "category": "Building A",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "LabA210",
    "name": "LabA210",
    "category": "Building A",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "LabA211",
    "name": "LabA211",
    "category": "Building A",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "LabA215",
    "name": "LabA215",
    "category": "Building A",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "LabA216",
    "name": "LabA216",
    "category": "Building A",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Laboratorium"
    ]
  },
  {
    "id": "B101",
    "name": "B101",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B102",
    "name": "B102",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B103",
    "name": "B103",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B104",
    "name": "B104",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B105",
    "name": "B105",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B108",
    "name": "B108",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B109",
    "name": "B109 (VCD)",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 0,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B110",
    "name": "B110 (VCD)",
    "category": "Building B",
    "floor": "Lantai 1",
    "capacity": 0,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B201",
    "name": "B201",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B202",
    "name": "B202",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B203",
    "name": "B203",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B204",
    "name": "B204",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B205",
    "name": "B205",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B206",
    "name": "B206",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B207",
    "name": "B207",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B208",
    "name": "B208",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B209",
    "name": "B209",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B210",
    "name": "B210",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B211",
    "name": "B211",
    "category": "Building B",
    "floor": "Lantai 2",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B301",
    "name": "B301",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B302",
    "name": "B302",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B303",
    "name": "B303",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B304",
    "name": "B304",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B305",
    "name": "B305",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B306",
    "name": "B306",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B307",
    "name": "B307",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B308",
    "name": "B308",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B309",
    "name": "B309",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B310",
    "name": "B310",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B311",
    "name": "B311",
    "category": "Building B",
    "floor": "Lantai 3",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B401",
    "name": "B401",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B402",
    "name": "B402",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B403",
    "name": "B403",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B404",
    "name": "B404",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B405",
    "name": "B405",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B406",
    "name": "B406",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B407",
    "name": "B407",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B408",
    "name": "B408",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B409",
    "name": "B409",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B410",
    "name": "B410",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  },
  {
    "id": "B411",
    "name": "B411",
    "category": "Building B",
    "floor": "Lantai 4",
    "capacity": 40,
    "facilities": [
      "Ruang kelas"
    ]
  }
];
