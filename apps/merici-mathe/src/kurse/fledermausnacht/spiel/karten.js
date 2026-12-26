// Grundrisse der Karten, nur Daten: Plätze von oben gesehen, x von 0 bis 12,2 und z von 0 (hinten) bis 6,1 (vorn).
// Hochkant werden x und z getauscht. Ort 0 ist immer die Höhle. Wie weit ein Weg ausschwingt, ergibt sich aus seiner Länge (lage.js).
export const MITTE = { x: 6.1, z: 3.05 };
export const ANLAGEN = {
  // Höhle links, fünf Plätze
  tal: {
    orte: [[0.2, 3.1], [3.6, 0.2], [3, 5.9], [6.8, 3], [10.7, 0.3], [11.7, 5.3]],
    wege: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [3, 5], [2, 5], [4, 5]],
  },
  // Höhle hinten in der Mitte, sieben Plätze ringsum
  kranz: {
    orte: [[6.1, 0.4], [2.5, 0.2], [0.3, 3.2], [3, 6], [6, 3.6], [9.2, 5.9], [12, 3.2], [9.6, 0.2]],
    wege: [[0, 1], [0, 4], [0, 7], [1, 2], [1, 4], [2, 3], [3, 4], [4, 5], [3, 5], [5, 6], [6, 7], [4, 7]],
  },
  // Höhle hinten in der Mitte, neun Plätze
  faecher: {
    orte: [[6.1, 0.6], [2.9, 0.2], [0.3, 2.5], [3.8, 3.4], [1.2, 5.9], [5.9, 5.8], [8.4, 3.4], [11.9, 2.4], [9.3, 0.2], [10.7, 5.9]],
    wege: [[0, 1], [0, 3], [0, 6], [0, 8], [1, 2], [2, 3], [2, 4], [4, 5], [3, 5], [5, 6], [5, 9], [6, 7], [7, 8], [7, 9]],
  },
  // Höhle links, Ring aus sieben Plätzen um eine Mitte
  stern: {
    orte: [[0.2, 3], [2.6, 0.2], [6.2, 0.2], [9.8, 0.2], [12.1, 3], [9.7, 5.9], [6, 6], [2.5, 5.9], [6.1, 3.2]],
    wege: [[0, 1], [0, 7], [0, 8], [1, 2], [2, 8], [6, 8], [2, 3], [3, 4], [4, 8], [4, 5], [5, 6], [6, 7]],
  },
  // Höhle links, neun Plätze
  wald: {
    orte: [[0.2, 3], [2.9, 0.2], [2.8, 6], [4.5, 3.1], [6.8, 0.2], [7, 6], [8.4, 3], [10.9, 0.2], [11.1, 6], [12.2, 3.2]],
    wege: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [4, 6], [5, 6], [4, 7], [5, 8], [6, 9], [7, 9], [8, 9]],
  },
};
