// Syllabus content — 24CS2003 Cloud and Edge Computing (BoS 07.10.2025)
window.SYLLABUS = {
  code: "24CS2003",
  title: "Cloud and Edge Computing",
  ltpc: { L: 3, T: 0, P: 0, C: 3 },
  totalHours: 45,
  bos: "07.10.2025",
  objectives: [
    "Compare the concepts of virtualization and its application in cloud",
    "Identify cloud service needs and implement real-world solutions through experiential learning",
    "Apply the security models in cloud environment and automate the configuration management"
  ],
  outcomes: [
    "Formulate the concept of virtualization in the cloud computing",
    "Construct the concepts of cloud storage, cloud networks and its management",
    "Identify the architecture, infrastructure and delivery models of cloud computing",
    "Classify the services using edge computing",
    "Apply the security models in the cloud environment",
    "Develop an automation solution for the cloud security and organizational strategy"
  ],
  modules: [
    { no: 1, title: "Introduction and Fundamental Concepts", hours: 7,
      topics: ["Cloud Computing Basics","Overview","Architecture","Deployment","Service models","Infrastructure as a Service (IaaS)","Platform as a Service (PaaS)","Application/Software as a Service (SaaS)","Virtualization","Cloud Tools","Software Components","APIs and SDKs","Accessing the Cloud","Cloud Simulator"] },
    { no: 2, title: "Cloud Computing as Distributed System Environment", hours: 7,
      topics: ["Designing applications for Cloud","Web Services and Service Oriented Architecture","XML","SOAP","WSDL and REST","Managing Data","OpenStack and MapReduce"] },
    { no: 3, title: "Recent Trends in Cloud Computing as an IoT Enterprise", hours: 7,
      topics: ["Case study with commercial clouds","Microsoft Azure and Google Cloud Platform","Cloud Security","Federated","Docker Container","Cloud Computing Challenges","Fog Computing"] },
    { no: 4, title: "Edge Computing", hours: 8,
      topics: ["Role of Cloud in IoT","IoT Cloud","Edge Computing Basics","Architectures","Applications","Edge Intelligence","Mobile Computing"] },
    { no: 5, title: "Cloud Security", hours: 8,
      topics: ["Cloud Infrastructure security: network, host and application level","Aspects of data security","Provider data and its security","Identity and access management architecture","IAM practices in the cloud","SaaS, PaaS, IaaS availability in the cloud"] },
    { no: 6, title: "Security and Organizational Strategy", hours: 8,
      topics: ["IoT and Edge Security","Physical and hardware security","Shell security","Cryptography","Software-Defined Perimeter","Blockchains and cryptocurrencies in IoT","Government regulations and intervention"] }
  ],
  textbooks: [
    "Dan Marinescu (2022), Cloud Computing: Theory and Practice, Third Edition, Elsevier (Morgan Kaufmann). ISBN 9780323852777.",
    "Mohiuddin Ahmed, Paul Haskell-Dowland (2024), Secure Edge Computing: Applications, Techniques and Challenges, First Edition, CRC Press. ISBN 9781032056326."
  ],
  references: [
    "Perry Lea (2020), IoT and Edge Computing for Architects, Second Edition, Packt Publishing. ISBN 1839218878.",
    "Javid Taheri, Shuiguang Deng (2020), Edge Computing: Models, Technologies and Applications. ISBN 978-1-78561-940-3.",
    "K. Anitha Kumari, G. Sudha Sadasivam, D. Dharani, M. Niranjanamurthy (2022), Edge Computing (Advances in Industry 4.0 and Machine Learning), CRC Press. ISBN 9781003230946.",
    "G. Nagarajan, R. I. Minu (2019), Edge Computing and Computational Intelligence Paradigms for the IoT, IGI Global. ISBN 1522585559.",
    "K. Anitha Kumari, G. Sudha Sadasivam, D. Dharani, M. Niranjanamurthy (2021), Edge Computing Fundamentals, Advances and Applications, CRC Press. ISBN 9781032850665."
  ]
};

window.CATEGORIES = [
  "Lecture PPT", "Lecture Notes", "Syllabus / Lesson Plan", "Question Bank",
  "Assignment", "Lab / Hands-on", "Assessment (CAT/Quiz)", "Video / Link", "Other"
];
