import requests

documents = [
    {
        "title": "Diabetes Overview",
        "source": "health-knowledge",
        "content": """Diabetes is a chronic disease that occurs when the pancreas does not produce enough insulin or when the body cannot effectively use the insulin it produces. There are three main types of diabetes. Type 1 diabetes is an autoimmune condition where the immune system attacks insulin-producing beta cells in the pancreas. It requires daily insulin injections. Type 2 diabetes is the most common form, where the body becomes resistant to insulin. It is strongly linked to obesity, physical inactivity, and poor diet. Gestational diabetes occurs during pregnancy and usually resolves after delivery. Common symptoms of diabetes include frequent urination, excessive thirst, unexplained weight loss, fatigue, blurred vision, and slow-healing wounds. Management includes blood sugar monitoring, medication, healthy diet, and regular exercise. Uncontrolled diabetes can lead to serious complications including heart disease, kidney failure, nerve damage, and vision loss."""
    },
    {
        "title": "Hypertension High Blood Pressure",
        "source": "health-knowledge",
        "content": """Hypertension or high blood pressure is a condition where the force of blood against artery walls is consistently too high. Normal blood pressure is below 120/80 mmHg. Hypertension is diagnosed when readings consistently exceed 130/80 mmHg. Primary hypertension has no identifiable cause and develops gradually over years. Secondary hypertension is caused by underlying conditions like kidney disease, thyroid problems, or sleep apnea. Risk factors include age, family history, obesity, sedentary lifestyle, smoking, excessive salt intake, stress, and excessive alcohol consumption. Symptoms are often absent, earning it the nickname the silent killer. Serious complications include heart attack, stroke, heart failure, kidney damage, and vision problems. Treatment includes lifestyle changes such as DASH diet, regular exercise, reducing salt intake, limiting alcohol, and quitting smoking. Medications include ACE inhibitors, beta blockers, diuretics, and calcium channel blockers."""
    },
    {
        "title": "Heart Disease and Prevention",
        "source": "health-knowledge",
        "content": """Heart disease refers to several types of heart conditions. The most common is coronary artery disease which affects blood flow to the heart. Types include coronary artery disease, heart arrhythmias, heart failure, heart valve disease, and congenital heart defects. Warning signs of a heart attack include chest pain or pressure, shortness of breath, pain radiating to the arm neck or jaw, nausea, and cold sweats. Major risk factors are high blood pressure, high cholesterol, smoking, diabetes, obesity, family history, age, and physical inactivity. Prevention strategies include regular exercise for at least 150 minutes per week, heart-healthy diet rich in fruits vegetables and whole grains, maintaining healthy weight, not smoking, limiting alcohol, managing stress, and regular health checkups. Treatment options include medications, lifestyle changes, angioplasty, stenting, and bypass surgery."""
    },
    {
        "title": "Mental Health and Depression",
        "source": "health-knowledge",
        "content": """Mental health includes emotional, psychological, and social well-being. Depression is one of the most common mental health disorders worldwide. Symptoms of depression include persistent sadness, loss of interest in activities, changes in appetite or weight, sleep disturbances, fatigue, difficulty concentrating, feelings of worthlessness, and thoughts of death or suicide. Anxiety disorders involve excessive fear or worry that interferes with daily activities. Common anxiety disorders include generalized anxiety disorder, panic disorder, social anxiety disorder, and phobias. Risk factors for mental health disorders include genetics, brain chemistry, trauma, life experiences, and family history. Treatment approaches include psychotherapy such as cognitive behavioral therapy, medications like antidepressants or anti-anxiety drugs, lifestyle changes including exercise, sleep, and social support. Early intervention is crucial for better outcomes. Seeking help from mental health professionals is important and not a sign of weakness."""
    },
    {
        "title": "Nutrition and Healthy Diet",
        "source": "health-knowledge",
        "content": """Good nutrition is fundamental to maintaining health and preventing chronic diseases. A balanced diet includes carbohydrates which provide energy and should come from whole grains, fruits, and vegetables. Proteins are essential for building and repairing tissues and include lean meats, fish, eggs, legumes, and dairy products. Healthy fats from sources like avocados, nuts, olive oil, and fatty fish support brain health and hormone production. Vitamins and minerals are micronutrients essential for various body functions. Vitamin D is important for bone health and immune function. Vitamin C supports immunity and collagen production. Iron is essential for red blood cell production. Calcium is crucial for bone and teeth health. Fiber from fruits, vegetables, and whole grains supports digestive health and helps prevent heart disease and diabetes. Staying hydrated by drinking 8 glasses of water daily is essential. Limiting processed foods, added sugars, saturated fats, and sodium reduces risk of chronic diseases. The Mediterranean diet is widely recommended for overall health benefits."""
    },
    {
        "title": "Exercise and Physical Fitness",
        "source": "health-knowledge",
        "content": """Regular physical activity is one of the most important things you can do for your health. Adults should aim for at least 150 minutes of moderate aerobic activity or 75 minutes of vigorous activity per week. Types of exercise include aerobic exercise like walking, running, swimming, cycling which improves cardiovascular health and burns calories. Strength training using weights or bodyweight exercises builds muscle mass and increases metabolism. Flexibility exercises like yoga and stretching improve range of motion and reduce injury risk. Balance exercises help prevent falls especially in older adults. Benefits of regular exercise include weight management, reduced risk of heart disease, type 2 diabetes, and some cancers, improved mental health and mood, stronger bones and muscles, better sleep, and increased energy levels. Even short bouts of activity throughout the day provide health benefits. Sedentary behavior is associated with increased risk of chronic diseases. Starting slowly and gradually increasing intensity helps prevent injuries."""
    },
    {
        "title": "Common Cold and Flu Prevention",
        "source": "health-knowledge",
        "content": """The common cold is caused by viruses, most commonly rhinoviruses. Symptoms include runny nose, sore throat, coughing, sneezing, mild headache, and mild fever. Influenza or flu is more severe than a cold and is caused by influenza viruses. Flu symptoms include high fever, severe body aches, fatigue, headache, dry cough, and sometimes vomiting and diarrhea. Prevention strategies include frequent handwashing with soap for at least 20 seconds, avoiding touching face especially eyes nose and mouth, annual flu vaccination which is recommended for everyone over 6 months old, maintaining distance from sick people, staying home when sick to prevent spreading illness, covering mouth and nose when coughing or sneezing, cleaning and disinfecting frequently touched surfaces. Treatment for cold and flu focuses on symptom relief including rest, staying hydrated, over-the-counter pain relievers, and decongestants. Antibiotics do not work against viral infections. Antiviral medications can reduce flu severity if taken within 48 hours of symptoms."""
    },
    {
        "title": "Sleep Health and Insomnia",
        "source": "health-knowledge",
        "content": """Sleep is essential for physical and mental health and overall well-being. Adults need 7 to 9 hours of sleep per night for optimal health. During sleep the body repairs tissues, consolidates memories, and releases hormones that regulate growth and appetite. Insomnia is difficulty falling or staying asleep and affects about 30 percent of adults. Causes of poor sleep include stress, anxiety, depression, irregular sleep schedule, caffeine and alcohol consumption, electronic device use before bed, sleep apnea, and certain medications. Health consequences of poor sleep include weakened immune system, weight gain, increased risk of heart disease and diabetes, impaired concentration and memory, mood disturbances, and increased accident risk. Sleep hygiene tips include maintaining consistent sleep schedule even on weekends, creating a dark quiet cool sleep environment, avoiding screens for one hour before bed, limiting caffeine after noon, avoiding large meals close to bedtime, regular exercise but not close to bedtime, relaxation techniques like meditation and deep breathing. Sleep apnea is a serious condition where breathing repeatedly stops during sleep and requires medical treatment including CPAP therapy."""
    },
    {
        "title": "Cancer Prevention and Early Detection",
        "source": "health-knowledge",
        "content": """Cancer is a group of diseases characterized by uncontrolled cell growth. It is the second leading cause of death worldwide. Common types include breast cancer, lung cancer, colorectal cancer, prostate cancer, and skin cancer. Risk factors include age, family history and genetics, tobacco use, excessive alcohol consumption, obesity, physical inactivity, exposure to radiation and certain chemicals, chronic infections, and excessive sun exposure. Prevention strategies include not smoking or using tobacco products, maintaining healthy weight through diet and exercise, limiting alcohol consumption, protecting skin from UV radiation with sunscreen and protective clothing, getting vaccinated against cancer-causing infections like HPV and Hepatitis B, avoiding exposure to known carcinogens, eating a healthy diet rich in fruits and vegetables. Early detection through screening tests significantly improves survival rates. Warning signs include unexplained weight loss, persistent fatigue, unusual lumps, changes in skin, persistent cough, and unusual bleeding."""
    },
    {
        "title": "First Aid and Emergency Response",
        "source": "health-knowledge",
        "content": """First aid is the immediate assistance given to someone who is injured or ill before professional medical help arrives. For heart attack call emergency services immediately, have person rest, loosen tight clothing, and give aspirin if not allergic and person is conscious. CPR or cardiopulmonary resuscitation should be performed if person is unresponsive and not breathing normally. Push hard and fast in center of chest at least 2 inches deep at rate of 100 to 120 per minute. For choking perform Heimlich maneuver by giving 5 back blows followed by 5 abdominal thrusts until object is dislodged. For bleeding apply direct pressure with clean cloth, elevate the wound if possible, and do not remove the cloth if it becomes soaked, add more on top. For burns cool the burn with cool running water for 20 minutes, cover with clean bandage, do not apply ice butter or toothpaste. For fractures immobilize the injured area, apply ice to reduce swelling, and seek medical attention. RICE method for sprains stands for Rest Ice Compression and Elevation. Always call emergency services for severe injuries or life-threatening conditions."""
    },
]

print("Cleaning old dynamic-update documents...")
try:
    import pymongo
    client = pymongo.MongoClient("mongodb+srv://bhargavbkdev_db_user:bhargav%402003@cluster0.m2uj5qn.mongodb.net/?appName=Cluster0")
    db = client["adaptive_rag"]
    r = db["documents"].delete_many({"source": {"$regex": "dynamic-update"}})
    print(f"Deleted {r.deleted_count} dynamic-update chunks")
    r2 = db["query_logs"].delete_many({})
    print(f"Cleared {r2.deleted_count} old query logs")
except Exception as e:
    print(f"Note: Could not pre-clean: {e}")

print("\n🏥 Adding health documents to knowledge base...")
print("-" * 50)

success = 0
for doc in documents:
    try:
        response = requests.post(
            "http://localhost:8000/api/documents/ingest",
            json=doc,
            timeout=30
        )
        if response.status_code == 200:
            result = response.json()
            print(f"✅ {doc['title']} — {result.get('chunks_created', 0)} chunks added")
            success += 1
        else:
            print(f"❌ Failed: {doc['title']} — {response.text[:100]}")
    except Exception as e:
        print(f"❌ Error: {doc['title']} — {e}")

print("-" * 50)
print(f"✅ Done! {success}/{len(documents)} documents added to health knowledge base!")
print("Go to http://localhost:3000 and ask health questions!")
