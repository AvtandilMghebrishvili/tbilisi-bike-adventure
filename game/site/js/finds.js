// Things to find. t(s) asks: is it happening now? s = the state of the ride (see tally() in main.js).
// Places carry x, z (metres) and r, so the map can hint at them; `test` tells tools/finds.mjs how to make the others happen.
const F = [], place = (id, x, z, r, ka, en, hka, hen, more) => F.push({ id, ka, en, hka, hen, x, z, r, t: s => s.on && s.to(x, z) < r && (!more || more(s)) }), deed = (id, ka, en, hka, hen, t, test) => F.push({ id, ka, en, hka, hen, t, test });

// The old town and the middle
place('freedom', 0, 0, 45, 'გიორგი ოქროში', 'George in gold', 'შემოუარე სვეტს, რომლის თავზეც გველეშაპს დღეც არ უთენდება.', 'Circle the column where the dragon never has a good day.');
place('parliament', -291, -366, 75, 'თაღების ქვეშ', 'Under the arches', 'რუსთაველზე შენობაა, რომლის წინაც ქალაქი ხშირად იკრიბება.', 'On Rustaveli stands the building the town likes to gather in front of.');
place('kashveti', -183, -508, 42, 'ქვა თქვა', 'The stone spoke', 'პარლამენტის პირდაპირ ეკლესიას სახელი ერთმა ძველმა ჭორმა შეარქვა.', 'Across from parliament, a church named after one very old piece of gossip.');
place('opera', -433, -905, 60, 'ზოლიანი ოპერა', 'Opera in stripes', 'იპოვე თეატრი, რომელმაც აღმოსავლური ხალათი ჩაიცვა და აღარ გაიხადა.', 'Find the theatre that put on an eastern robe and never took it off.');
place('rust', -883, -1033, 40, 'შოთა შოთაზე', 'Shota on Shota', 'პოეტი საკუთარი გამზირის ბოლოში დგას და მეტროს ელოდება.', 'The poet stands at the end of his own avenue, as if waiting for the metro.');
place('iveria', -650, -1165, 75, 'კოშკი ვარდებზე', 'Tower on the roses', 'მაღალი სასტუმრო ვარდების მოედანს დაჰყურებს.', 'A tall hotel looks down on the square of roses.');
place('clock', 417, -267, 26, 'დალეული საათი', 'The tipsy clock', 'შავთელზე კოშკი რელსს მიყრდნობია. ნუ შეეხები, ასე სჭირდება.', 'On Shavteli a tower leans on a steel beam. Leave it, it likes it that way.');
place('anchi', 447, -235, 26, 'ყველაზე უფროსი', 'The eldest', 'საათის მეზობლად ეკლესია დგას, მეექვსე საუკუნიდან.', 'Next door to the clock, a church that has stood since the sixth century.');
place('sioni', 501, 229, 32, 'ვაზის ჯვარი', 'Vine cross', 'მტკვართან ტაძარია, სადაც ვაზისგან შეკრულ ჯვარს ინახავენ.', 'By the river, the cathedral that keeps a cross made of vine.');
place('chardin', 591, 337, 30, 'მოგზაურის ქუჩა', 'The traveller\'s street', 'ფრანგ მოგზაურს აქ ქუჩა აჩუქეს, მერე კი მაგიდებით შეავსეს.', 'A French traveller was given a street here, and then it was filled with tables.');
place('synagogue', 479, 381, 28, 'ერთი ქუჩა, ბევრი ლოცვა', 'One street, many prayers', 'კოტე აფხაზის ქუჩასთან აგურის დიდი სინაგოგაა.', 'A great brick synagogue stands by Kote Abkhazi Street.');
place('mosque', 718, 690, 38, 'ერთ ჭერქვეშ', 'Under one roof', 'მეჩეთი, სადაც სუნიტები და შიიტები ერთად ლოცულობენ.', 'The mosque where Sunni and Shia pray side by side.');
place('baths', 790, 560, 60, 'კვერცხის სუნი? არა, აბანო', 'Eggs? No, baths', 'აგურის გუმბათებს ორთქლი ასდის. ცხვირი თავად მიგიყვანს.', 'Steam lifts off the brick domes. Your nose will lead you.');
place('peace', 545, 47, 85, 'მინის ტალღა', 'A wave of glass', 'ხიდი, რომელსაც ქალაქი ათას სახელს ეძახის.', 'The bridge the town has a thousand nicknames for.');
place('rike', 723, -89, 75, 'გიგანტის მილები', 'The giant\'s pipes', 'რიყის პარკში ორი უზარმაზარი მილი წევს და არავინ უკრავს.', 'Two enormous tubes lie in Rike Park, and nobody plays them.');
place('metekhi', 810, 362, 48, 'მეფე კლდეზე', 'King on the cliff', 'ვახტანგი ცხენიდან ქალაქს დაჰყურებს. შენ ველოსიპედიდან დახედე.', 'Vakhtang watches the town from a horse. You try it from a saddle.');
place('betlemi', 235, 477, 40, 'კიბე კიბეზე', 'Stairs upon stairs', 'ბეთლემის აღმართი. ველოსიპედი აქ სტუმარია.', 'Betlemi Ascent. A bicycle is only a guest here.');
place('gudiashvili', 205, 278, 38, 'მხატვრის მოედანი', 'The painter\'s square', 'სოლოლაკის კუთხეში მოედანი ლადოს სახელს ატარებს.', 'A square on the edge of Sololaki is named after Lado the painter.');
place('narikala', 632, 609, 110, 'ციხე, რომელიც არ ჩქარობს', 'A fortress in no hurry', 'ნარიყალა ათას ხუთას წელზე მეტია გელოდება.', 'Narikala has been waiting for you for over fifteen hundred years.');
place('mother', 270, 605, 85, 'ჯერ თასი', 'First the bowl', 'დედა ქალაქს ღვინოც უჭირავს და ხმალიც. არჩევანი შენზეა.', 'She holds wine and a sword. Which one you get is up to you.');
place('botanic', 540, 710, 60, 'ფესვები', 'Roots', 'ციხის უკან ხეობა ბოტანიკურ ბაღს ეკუთვნის.', 'The valley behind the fortress belongs to the botanical garden.');
place('mushrooms', 429, -625, 85, 'საბუთები სოკოს ქვეშ', 'Papers under mushrooms', 'სად იღებენ პასპორტს თეთრი ქუდების ქვეშ?', 'Where do people collect passports under giant white caps?');
place('drybridge', 264, -1027, 55, 'სამოვარი ვის უნდა?', 'Anyone for a samovar?', 'მშრალ ხიდთან ბებიის კარადაა გადმოლაგებული.', 'By the Dry Bridge somebody\'s grandmother\'s cupboard is laid out for sale.');
place('blue', -1040, -1612, 48, 'ლურჯი, რომელიც ლურჯი აღარაა', 'Blue, though no longer', 'ვერაში მონასტერს ფერი სახელად შერჩა.', 'In Vera a monastery kept its colour only in its name.');

// Across the river and further
place('sameba', 1250, -461, 110, 'ყველა ფანჯრიდან', 'From every window', 'ოქროს გუმბათი, რომლითაც ქალაქში გზას იგნებენ.', 'The golden dome the whole town finds its way by.');
place('marjani', -351, -1795, 48, 'კოტეს მოედანი', 'Kote\'s square', 'რეჟისორის სახელობის მოედანი აღმაშენებლის გამზირზე.', 'A square on Aghmashenebeli that carries a stage director\'s name.');
place('station', -365, -3238, 110, 'მატარებელი არ დაელოდება', 'The train won\'t wait', 'სადგურის მოედანზე ყველა ჩქარობს. შენ არა.', 'On Station Square everybody hurries. You need not.');
place('mushtaidi', -1249, -3327, 120, 'მემანქანე მეოთხე კლასიდან', 'Driver, fourth grade', 'მუშტაიდში რკინიგზაა, რომელსაც ბავშვები მართავენ.', 'In Mushtaidi there is a railway run by children.');
place('arena', -1080, -3453, 190, 'ორმოცდაათი ათასი ყელი', 'Fifty thousand throats', 'დინამოს სტადიონს ირგვლივ შემოუარე.', 'Ride up to the Dinamo stadium.');
place('heroes', -1537, -2291, 90, 'რომელი გასასვლელი?', 'Which exit was it?', 'გმირთა მოედანზე გზები ერთმანეთს ეხვევა. შენც ჩაეხვიე.', 'At Heroes\' Square the roads are tied in a knot. Join in.');
place('bush', 2966, 264, 70, 'პრეზიდენტის გზა', 'President\'s road', 'აეროპორტისკენ ამერიკის პრეზიდენტის ქუჩა მიდის.', 'The road towards the airport carries an American president\'s name.');
place('chronicle', 757, -8563, 95, 'ქვის წიგნი', 'A book of stone', 'თბილისის ზღვის თავზე სვეტები საქართველოს ამბავს ყვებიან.', 'Above the Tbilisi Sea, pillars tell the story of the country.');
place('makhata', 3284, -2293, 130, 'მეორე ოქრო', 'The other gold', 'მახათას მთაზეც დიდი ტაძარი დგას. იქიდან სამება პატარაა.', 'Makhata hill has a great church too. From there Sameba looks small.');
place('akhmeteli', 1091, -10881, 80, 'ბოლო გაჩერება', 'End of the line', 'წითელი ხაზის ჩრდილოეთი ბოლო, ახმეტელის თეატრთან.', 'The north end of the red line, at Akhmeteli Theatre.');
place('varketili', 5767, 167, 80, 'მეორე ბოლო', 'The other end', 'და იმავე ხაზის მეორე ბოლო, ვარკეთილში.', 'And the other end of the same line, in Varketili.');
place('turtle', -3850, -870, 130, 'კუს ტემპი', 'Turtle pace', 'ტბა ვაკის თავზე, რომელსაც კუს სახელი ჰქვია.', 'A lake above Vake, named after a turtle.');
place('lisi', -5732, -5764, 330, 'დილის სირბილი', 'Morning joggers', 'ლისის ტბას ნახევარი ქალაქი სირბილით უვლის.', 'Half the town runs round Lisi Lake.');
place('pantheon', -1049, -270, 65, 'მთის სტუმრები', 'Guests of the mountain', 'მამადავითთან მწერლები განისვენებენ.', 'Writers rest beside Mama Daviti church.');
place('funicular', -803, -209, 65, 'ჯობს ბაგირით', 'The rope does it better', 'მთაწმინდაზე ვაგონი 1905 წლიდან დადის. შენ გადაწყვიტე, რომ ფეხები გაქვს.', 'A carriage has climbed Mtatsminda since 1905. You decided you have legs.');
place('wheel', -1697, -233, 120, 'ბორბალი ბორბალთან', 'Wheel meets wheel', 'მიაგორე ორი ბორბალი ერთ ძალიან დიდთან, მთის თავზე.', 'Bring two wheels to one very big wheel at the top of the hill.');
place('tower', -1330, -255, 95, 'ანძის ძირში', 'At the foot of the mast', 'ღამით ეს ანძა ანათებს და მთელი ქალაქი ხედავს.', 'At night this mast glitters for the whole town.');

// On the bike
deed('bell', 'ზრრრ', 'Trrring', 'დარეკე ზარი.', 'Ring your bell.', s => s.bells > 0, 'g.keys("KeyB")');
deed('bell7', 'ქორწილი მოდის', 'Here comes the wedding', 'შვიდჯერ ზედიზედ დარეკე.', 'Ring seven times without a pause.', s => s.bells >= 7, 'for(let i=0;i<7;i++){g.keys("KeyB");g.sim(.3)}');
deed('wave', 'გაგიმარჯოს', 'Gagimarjos', 'დაურეკე ზარი გამვლელს ახლოდან.', 'Ring at a passer-by from close up.', s => s.waved, 'g.meet();g.keys("KeyB");g.sim(.3)');
deed('hop', 'ორმო იყო', 'There was a hole', 'ახტი.', 'Jump.', s => s.air, 'g.keys("Space");g.sim(.4)');
deed('longhop', 'თითქმის მფრინავი', 'Nearly a pilot', 'დარჩი ჰაერში წამის სამი მეოთხედი.', 'Stay off the ground for three quarters of a second.', s => s.landed > .75, 'g.road();g.bike.v=9;g.keys("Space");g.sim(1.6)');
deed('wheelie', 'ცალ ბორბალზე', 'Half a bicycle', 'ხუთი წამი მხოლოდ უკანა ბორბალზე.', 'Five seconds on the back wheel alone.', s => s.wheelieT > 5, 'g.road();g.hold(["KeyW","KeyQ"],7.5)');
deed('fast', 'დაღმართმა ქნა', 'Blame the hill', 'გადააჭარბე 50 კმ/სთ-ს.', 'Go over 50 km/h.', s => s.v * 3.6 > 50, 'g.road();g.bike.v=16;g.sim(.3)');
deed('slow', 'ნელა იარე', 'Go slowly', 'ოცი წამი იარე ხუთ კმ/სთ-ზე ნელა, გაუჩერებლად.', 'Ride below 5 km/h for twenty seconds without stopping.', s => s.slowT > 20, 'g.road();for(let i=0;i<80;i++){g.bike.v=1;g.sim(.3)}');
deed('skid', 'აქ ვიღაცამ დაამუხრუჭა', 'Somebody braked here', 'დაამუხრუჭე ისე, რომ საბურავმა იკივლოს.', 'Brake until the tyre squeals.', s => s.skidT > .3, 'g.road();g.bike.v=14;g.hold(["KeyS"],1)');
deed('horn', 'მიდი რა, ძმაო', 'Come on, brother', 'დადექი მანქანის წინ და დაელოდე ქართულ რეაქციას.', 'Stand in front of a car and wait for the local reaction.', s => s.honked, 'g.block();g.sim(16)');
deed('red', 'წითელია', 'It is red', 'შუქნიშანთან ხუთი წამი იდექი. გაგიკვირდება, მაგრამ შეიძლება.', 'Wait at the lights for five seconds. Surprisingly, it can be done.', s => s.lightT > 5, 'g.lights();g.sim(6)');
deed('against', 'ვითომ არ იცოდი', 'You did not know, right', 'შედი ცალმხრივ ქუჩაში საპირისპირო მხრიდან.', 'Enter a one-way street from the wrong end.', s => s.wrongT > 2, 'g.wrong();g.sim(3)');
deed('stairs', 'კბილები დაითვალე', 'Count your teeth', 'ჩადი კიბეზე ველოსიპედით.', 'Take the bike down a flight of steps.', s => s.stepT > .5, 'g.steps();g.sim(1)');
deed('deadend', 'ჩიხი', 'Dead end', 'შედი ქუჩაზე, რომელიც არსად მიდის.', 'Ride into a street that goes nowhere.', s => s.on && / Dead End$/.test(s.street), 'g.street(/ Dead End$/);g.sim(.6)');
deed('grass', 'მწვანე ზოლი', 'Green lane', 'გადადი გზიდან მინდორზე და იარე.', 'Leave the road and ride across a field.', s => s.offT > 4, 'g.field();g.sim(5)');
deed('bridge', 'გაღმა', 'The far bank', 'გადადი მტკვარზე.', 'Cross the Mtkvari.', s => s.on && s.bridge && s.riverD < 40, 'for(let i=0;i<4;i++){g.bridge(i);g.sim(.6)}');
deed('bridges4', 'ოთხი ხიდი', 'Four bridges', 'მტკვარს ოთხ სხვადასხვა ხიდზე გადაუარე.', 'Cross the river by four different bridges.', s => s.bridges >= 4, 'for(let i=0;i<9;i++){g.bridge(i*2+1);g.sim(.6)}');
deed('back', 'ვინ მოგდევს?', 'Who is behind you?', 'იარე და უკან გაიხედე ორი წამი. ფრთხილად.', 'Look over your shoulder for two seconds as you ride. Careful.', s => s.backT > 2, 'g.road();g.bike.v=5;g.hold(["KeyC","KeyW"],2.6)');
deed('up', 'ფილტვები სადღაა', 'Where are my lungs', 'ადი ზღვის დონიდან 700 მეტრზე.', 'Climb to 700 metres above the sea.', s => s.on && s.y > 700, 'g.high(705);g.sim(.6)');
deed('sea', 'ზღვა ზღვის გარეშე', 'A sea without a sea', 'მიდი თბილისის ზღვამდე. მარილი არ სჭირდება.', 'Reach the Tbilisi Sea. No salt included.', s => s.on && s.sea < 100, 'g.shore();g.sim(.6)');
deed('still', 'არსად გეჩქარება', 'Nowhere to be', 'გაჩერდი და ერთი წუთი უყურე ქალაქს.', 'Stop and watch the town for one minute.', s => s.stillT > 60, 'g.road();g.sim(62)');
deed('walk', 'ფეხით უფრო იაფია', 'Walking is cheaper', 'ჩამოდი და ორმოცდაათი ნაბიჯი გაიარე.', 'Get off and walk fifty steps.', s => s.walkD > 35, 'g.road();g.keys("KeyE");g.hold(["KeyW","ShiftLeft"],12)');
deed('dog', 'ყვითელი საყურე', 'Yellow earring', 'რუსთაველზე ვიღაც ტროტუარზე გდია და არაფერი ანაღვლებს.', 'On Rustaveli somebody lies on the pavement without a care.', s => s.crit('dog') < 5, 'g.visit("dog");g.sim(.6)');
deed('dog2', 'აბანოს დარაჯი', 'Guard of the baths', 'გუმბათებთან თბილ აგურზე სძინავს. სამსახურშია.', 'Asleep on warm brick by the domes. On duty.', s => s.crit('dog2') < 5, 'g.visit("dog2");g.sim(.6)');
deed('cat', 'ეზოს თავმჯდომარე', 'Chair of the courtyard', 'დახრილ საათთან ვიღაც გაკვირდება და ხმას არ გაძლევს.', 'By the leaning clock somebody is judging you in silence.', s => s.crit('cat') < 5, 'g.visit("cat");g.sim(.6)');
deed('cat2', 'არ იყიდება', 'Not for sale', 'მშრალ ხიდთან ერთი გამყიდველი ფუმფულაა.', 'Near the Dry Bridge one of the sellers is fluffy.', s => s.crit('cat2') < 6, 'g.visit("cat2");g.sim(.6)');
deed('night', 'ღამის ცვლა', 'Night shift', 'იარე ღამით.', 'Ride at night.', s => s.on && s.hour === 'night' && s.v > 3, 'g.hour("night");g.road();g.bike.v=6;g.sim(.6)');
deed('dawn', 'თონე უკვე ანთია', 'The bread oven is lit', 'იარე მზის ამოსვლისას.', 'Ride at sunrise.', s => s.on && s.hour === 'sunrise' && s.v > 3, 'g.hour("sunrise");g.road();g.bike.v=6;g.sim(.6)');
deed('km1', 'პირველი კილომეტრი', 'The first one', 'გაიარე კილომეტრი.', 'Ride a kilometre.', s => s.odo > 1000, 'g.bike.odo=1001;g.sim(.6)');
deed('km10', 'ხაჭაპური დაიმსახურე', 'You earned a khachapuri', 'გაიარე ათი კილომეტრი.', 'Ride ten kilometres.', s => s.odo > 10000, 'g.bike.odo=10001;g.sim(.6)');
deed('km42', 'ფილიპიდე ტირის', 'Pheidippides weeps', 'გაიარე 42.2 კილომეტრი. დღესვე სავალდებულო არ არის.', 'Ride 42.2 km. It need not be today.', s => s.odo > 42195, 'g.bike.odo=42200;g.sim(.6)');
deed('streets25', 'ტაქსისტი', 'Taxi driver', 'გაიარე ოცდახუთი სხვადასხვა ქუჩა.', 'Ride along twenty-five different streets.', s => s.streets >= 25, 'for(let i=0;i<60;i++){g.street(/ Street$/,i*7);g.sim(.3)}');
deed('metro5', 'მიწისზედა მეტრო', 'Overground metro', 'მიადექი მეტროს ხუთ სხვადასხვა სადგურს.', 'Ride up to five different metro stations.', s => s.metros >= 5, 'for(let i=0;i<6;i++){g.metro(i);g.sim(.3)}');
deed('photo', 'ჩიტი გამოფრინდება', 'Say khinkali', 'გადაიღე ფოტო.', 'Take a photo.', s => s.photos > 0, 'g.road();g.photo();g.menu(null);g.sim(.6)');
deed('nightphoto', 'ნუ აკანკალდები', 'Hold it steady', 'გადაიღე ფოტო ღამით.', 'Take a photo at night.', s => s.nightPhotos > 0, 'g.hour("night");g.road();g.photo();g.menu(null);g.sim(.6)');
deed('half', 'ნახევარი გზა', 'Halfway round', 'იპოვე ყველაფრის ნახევარი.', 'Find half of everything.', s => s.found >= Math.floor(F.length / 2), 'g.road();g.fill();g.sim(20)');
export const FINDS = F;
