/* Beyond the Highway: suggested feature tags by category.
   One shared list used by the owner card editor, the admin Places form and
   the data feed for the AI agent. Owners can always add their own tags too. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BTH_TAGS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var FOOD = ['Breakfast', 'Brunch', 'Patio', 'Dine In', 'Takeout', 'Delivery', 'Reservations', 'Licensed', 'Family Friendly', 'Kids Menu', 'Vegetarian Options', 'Gluten-Free Options', 'Live Music', 'Wheelchair Accessible'];
  var BAR = ['Breakfast', 'Brunch', 'Patio', 'Dine In', 'Takeout', 'Reservations', 'Cocktails', 'Live Music', 'Trivia Nights', 'Karaoke', 'Sports on TV', 'Pool Tables', 'Private Events', 'Late Night', 'Family Friendly', 'Wheelchair Accessible'];
  var CAFE = ['Breakfast', 'Brunch', 'Baked Goods', 'Free Wi-Fi', 'Patio', 'Takeout', 'Delivery', 'Vegetarian Options', 'Gluten-Free Options', 'Family Friendly', 'Wheelchair Accessible'];
  var STAY = ['Pool', 'Hot Tub', 'Fitness Centre', 'Free Breakfast', 'Free Wi-Fi', 'Free Parking', 'Pet Friendly', 'Restaurant On Site', 'Bar or Lounge', 'Airport Shuttle', 'Business Centre', 'Meeting Rooms', 'Kitchenette', 'Laundry', 'Air Conditioning', 'EV Charging', 'Wheelchair Accessible'];
  var WATER = ['Fishing', 'Boat Launch', 'Swimming', 'Camping Nearby', 'Kayak Rental', 'Canoe Rental', 'Guided Trips', 'Gear Rental', 'Picnic Area', 'Washrooms', 'Pet Friendly', 'Wheelchair Accessible'];
  var RINK = ['Free', 'Lit at Night', 'Warm-Up Shelter', 'Skate Rental', 'Hockey', 'Family Skating', 'Washrooms', 'Wheelchair Accessible'];
  var GENERIC = ['Locally Owned', 'Family Owned', 'Free Estimates', 'Emergency Service', 'Residential', 'Commercial', 'Licensed', 'Insured', 'Online Booking', 'Delivery', 'Open Late', 'Wheelchair Accessible'];

  var SETS = {
    'fine dining': FOOD, 'restaurants': FOOD, 'fast food': FOOD, 'pizza & donair': FOOD,
    'bars & nightlife': BAR,
    'cafes': CAFE,
    'hotels & stays': STAY,
    'lakes': WATER, 'lakes & outfitters': WATER,
    'outdoor rinks': RINK,
    'winter': ['Skiing', 'Snowshoeing', 'Skating', 'Snowmobiling', 'Ice Fishing', 'Tobogganing', 'Free', 'Family Friendly', 'Warm-Up Shelter', 'Equipment Rental', 'Wheelchair Accessible'],
    'handcrafted & home based businesses': ['Handmade', 'Baked Goods', 'Jewelry', 'Art', 'Clothing', 'Gifts', 'Custom Orders', 'Online Orders', 'Pickup', 'Local Delivery', 'Market Vendor'],
    'festivals': ['Annual', 'Free Admission', 'Family Friendly', 'Live Music', 'Food Vendors', 'Outdoor', 'Indoor', 'Kids Activities', 'Fireworks', 'Wheelchair Accessible'],
    'gas stations': ['Diesel', 'Propane', 'Car Wash', 'Convenience Store', 'Food', 'ATM', 'Open 24 Hours', 'EV Charging', 'Washrooms'],
    'provincial parks': ['Camping', 'Hiking', 'Fishing', 'Boat Launch', 'Beach', 'Playground', 'Picnic Area', 'Washrooms', 'Pet Friendly', 'Day Use', 'Wheelchair Accessible'],
    'parks & playgrounds': ['Playground', 'Picnic Area', 'Washrooms', 'Splash Pad', 'Walking Paths', 'Dog Friendly', 'Sports Courts', 'Free', 'Wheelchair Accessible'],
    'realtors': ['Residential', 'Commercial', 'First-Time Buyers', 'Rentals', 'Property Management', 'Relocation Help', 'New Builds', 'Bilingual'],
    'spray parks': ['Free', 'Toddler Friendly', 'Washrooms', 'Shade', 'Playground', 'Picnic Area', 'Wheelchair Accessible'],
    'banks & atms': ['ATM', 'Personal Banking', 'Business Banking', 'Mortgages', 'Drive-Through', 'Foreign Currency', 'Wheelchair Accessible'],
    'sporting goods': ['Hunting', 'Fishing', 'Camping', 'Hockey', 'Winter Gear', 'Bikes', 'Repairs', 'Rentals', 'Custom Orders', 'Licences'],
    'taxis': ['Open 24 Hours', 'Airport Rides', 'Accessible Vehicles', 'Book Ahead', 'Card Payment', 'Group Rides', 'Delivery'],
    'museums': ['Free Admission', 'Family Friendly', 'Guided Tours', 'Gift Shop', 'Exhibits', 'Kids Programs', 'Group Visits', 'Wheelchair Accessible'],
    'trails': ['Hiking', 'Biking', 'Walking', 'Running', 'Skiing', 'Snowshoeing', 'Dog Friendly', 'Beginner', 'Moderate', 'Advanced', 'Washrooms', 'Parking', 'Wheelchair Accessible'],
    'gift & novelty': ['Souvenirs', 'Local Made', 'Cards', 'Toys', 'Seasonal', 'Gift Wrapping', 'Custom Orders'],
    'campgrounds': ['RV Sites', 'Tent Sites', 'Power Hookups', 'Showers', 'Washrooms', 'Firewood', 'Pet Friendly', 'Playground', 'Boat Launch', 'Reservations', 'Wheelchair Accessible'],
    'golf': ['18 Holes', '9 Holes', 'Driving Range', 'Putting Green', 'Club Rentals', 'Cart Rentals', 'Restaurant', 'Lessons', 'Pro Shop', 'Tournaments'],
    'grocery stores': ['Fresh Produce', 'Bakery', 'Deli', 'Butcher', 'Pharmacy', 'Organic', 'Delivery', 'Pickup', 'Open Late', 'Wheelchair Accessible'],
    'air travel': ['Airport', 'Car Rentals', 'Taxis', 'Charter Flights', 'Cargo', 'Parking', 'Lounge', 'Wheelchair Accessible'],
    'family fun': ['Indoor', 'Outdoor', 'Birthday Parties', 'Toddlers', 'Kids', 'Teens', 'Admission Fee', 'Free', 'Wheelchair Accessible'],
    'skate parks': ['Free', 'Lit at Night', 'Beginner Friendly', 'Bowl', 'Street', 'Washrooms', 'Wheelchair Accessible'],
    'florists': ['Delivery', 'Weddings', 'Funerals', 'Custom Arrangements', 'Plants', 'Same-Day', 'Gift Baskets'],
    'art & galleries': ['Local Artists', 'Free Admission', 'Gift Shop', 'Workshops', 'Exhibits', 'Custom Work', 'Wheelchair Accessible'],
    'theatres': ['Live Shows', 'Movies', 'Concerts', 'Family Shows', 'Tickets Online', 'Concessions', 'Wheelchair Accessible'],
    'pharmacies': ['Prescriptions', 'Walk-In Clinic', 'Vaccinations', 'Delivery', 'Open Late', 'Drive-Through', 'Wheelchair Accessible'],
    'convenience stores': ['Open Late', 'Open 24 Hours', 'Lottery', 'ATM', 'Fuel', 'Snacks', 'Hot Food'],
    'hospital & health': ['Emergency', 'Urgent Care', 'Walk-In Clinic', 'Lab Services', 'Pharmacy', 'Wheelchair Accessible'],
    'trophies & engraving': ['Trophies', 'Engraving', 'Plaques', 'Custom Orders', 'Awards', 'Signs', 'Rush Orders']
  };

  function keyOf(c) {
    return String(c || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }
  // Always returns a list. Categories without their own list get a general one.
  function forCategory(c) {
    return (SETS[keyOf(c)] || GENERIC).slice();
  }
  // Clean a list of tags typed or chosen by a person: trimmed, no duplicates, short, capped.
  function clean(list, max) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (t) {
      t = String(t == null ? '' : t).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
      var k = t.toLowerCase();
      if (t && !seen[k]) { seen[k] = 1; out.push(t); }
    });
    return out.slice(0, max || 14);
  }
  return { SETS: SETS, GENERIC: GENERIC, keyOf: keyOf, forCategory: forCategory, clean: clean };
});
