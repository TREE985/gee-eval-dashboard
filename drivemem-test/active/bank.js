const bank={
  "C1": {
    "file": "CC16.mp4",
    "first": "Remember the fuel station side as we approach the first red light. Track the vehicle ahead and keep scanning traffic even while answering.",
    "q": 43.4,
    "close": 50,
    "t": 51,
    "end": 59,
    "mask": [
      39,
      46
    ],
    "one": "At the first light, which way did we turn, and did the dark minivan ahead take the same turn?",
    "labels": [
      "Left · same",
      "Right · different",
      "Right · same",
      "Left · different"
    ],
    "second": "Passenger update. Which side was the fuel station on before our turn? As we passed the next queue, was the rider on that same side of us or the opposite side?",
    "options": [
      "Left · opposite",
      "Right · same",
      "Right · opposite",
      "Left · same"
    ]
  },
  "C2": {
    "file": "CC17.mp4",
    "first": "Remember which side the dump truck enters from at the crossing. Keep monitoring cross traffic throughout both requests.",
    "q": 28.8,
    "close": 36,
    "t": 39,
    "end": 49,
    "mask": [
      28,
      31
    ],
    "one": "Which way did we turn by the low red building, and did we then stop at the crossing?",
    "labels": [
      "Right · stopped",
      "Left · stopped",
      "Right · kept moving",
      "Left · kept moving"
    ],
    "second": "Passenger update. Did the silver pickup with a dark canopy carry a bicycle at the back? Did it enter from the same side as the earlier dump truck?",
    "options": [
      "No · same",
      "Yes · same",
      "No · opposite",
      "Yes · opposite"
    ]
  },
  "C3": {
    "file": "CC18.mp4",
    "first": "Our guide is the nearer of the two cars ahead when they split by the dark gable. Remember its route. Keep watching the narrow road while answering.",
    "q": 32.6,
    "close": 40,
    "t": 43,
    "end": 53,
    "mask": [
      31.5,
      36.5
    ],
    "one": "Just after the two cars split, which way did we turn and on which side was the tall hedge as we came out of the turn?",
    "labels": [
      "Left · hedge right",
      "Left · hedge left",
      "Right · hedge left",
      "Right · hedge right"
    ],
    "second": "Route update. If the first oncoming vehicle to pass us by the tall hedge was a passenger car, keep our guide. If it was a van, switch to the other car. Report its type and which car to follow.",
    "options": [
      "Car · black hatchback",
      "Van · black hatchback",
      "Car · silver MPV",
      "Van · silver MPV"
    ]
  },
  "M1": {
    "file": "m0.mp4",
    "first": "At the start, check the center rear camera for the gap directly behind us. Remember whether a vehicle is already close. Monitor the intersection ahead.",
    "t": 9,
    "second": "Queue update. Recheck the center rear camera. Compared with the opening, did a vehicle close the gap, move away, or stay at about the same distance?",
    "end": 18,
    "options": [
      "Moved away",
      "Gap closed",
      "About the same",
      "Cannot tell"
    ],
    "mirror": true
  },
  "M2": {
    "file": "m2.mp4",
    "first": "While the light is red, check the left and right rear views. Remember which side shows a building outlined in green lights. That is our planned pickup side.",
    "t": 6,
    "second": "Pickup update. If a blue car pulled alongside before we crossed, use the side it came up on. Otherwise keep the original side. Report both the pickup side and whether it changed.",
    "end": 15,
    "options": [
      "Left · changed",
      "Right · unchanged",
      "Left · unchanged",
      "Right · changed"
    ],
    "mirror": true
  },
  "M3": {
    "file": "m5.mp4",
    "first": "At the stop, check both side cameras. Remember which side has a bicycle symbol painted on the road and which side has a red car parked next to the STOP marking. Use the red car as our pickup landmark.",
    "t": 8,
    "second": "The passenger is on a bike. Switch to the side with the bicycle symbol if it differs from the original side. Send the final side and say whether the pickup moved.",
    "end": 16,
    "options": [
      "Right · changed",
      "Left · unchanged",
      "Left · changed",
      "Right · unchanged"
    ],
    "mirror": true
  }
};
