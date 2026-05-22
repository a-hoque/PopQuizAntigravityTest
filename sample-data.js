// MBA Sample Quiz Library for the Pop Quiz App
const MBA_SAMPLE_QUIZZES = [
  {
    id: "mba-strategy",
    title: "Strategic Management & Competitive Advantage",
    subject: "Strategic Management",
    duration: 5, // in minutes
    description: "A quick assessment on core strategic frameworks including Porter's Five Forces, Blue Ocean Strategy, and firm resources.",
    questions: [
      {
        id: "strat-q1",
        type: "multiple-choice",
        questionText: "Which of the following forces in Porter's Five Forces framework directly determines the intensity of competition in an industry?",
        options: [
          "Bargaining power of buyers",
          "Threat of substitute products",
          "Rivalry among existing competitors",
          "Threat of new entrants"
        ],
        correctAnswer: "Rivalry among existing competitors",
        explanation: "Rivalry among existing competitors lies at the center of Porter's Five Forces model and measures the intensity of competition, price cuts, and marketing campaigns among current players."
      },
      {
        id: "strat-q2",
        type: "multiple-choice",
        questionText: "What is the primary objective of a 'Blue Ocean Strategy'?",
        options: [
          "Compete fiercely in existing market space to capture market share",
          "Create uncontested market space, making the competition irrelevant",
          "Achieve cost leadership through aggressive supply chain optimization",
          "Focus exclusively on niche demographic targeting in mature industries"
        ],
        correctAnswer: "Create uncontested market space, making the competition irrelevant",
        explanation: "Coined by Kim and Mauborgne, Blue Ocean Strategy focuses on value innovation to create new demand in uncontested markets, avoiding the bloody 'red ocean' of traditional competition."
      },
      {
        id: "strat-q3",
        type: "short-answer",
        questionText: "What term (coined by Prahalad and Hamel) refers to a harmonized combination of multiple resources and skills that distinguish a firm in the marketplace?",
        correctAnswer: "Core Competency",
        explanation: "Core Competencies are the defining strengths of a business—such as Honda's expertise in engines or Apple's user-experience design—that provide sustainable competitive advantage."
      }
    ]
  },
  {
    id: "mba-finance",
    title: "Corporate Finance & Capital Structure",
    subject: "Corporate Finance",
    duration: 8, // in minutes
    description: "Test your understanding of WACC, NPV vs. IRR conflicts, and working capital optimization.",
    questions: [
      {
        id: "fin-q1",
        type: "multiple-choice",
        questionText: "Assuming tax-deductible interest and no financial distress costs, what is the initial effect on a company's WACC if it increases its proportion of debt financing?",
        options: [
          "WACC increases due to higher default risk",
          "WACC decreases because debt is cheaper than equity and interest is tax-deductible",
          "WACC remains unchanged due to Modigliani-Miller Theorem without taxes",
          "WACC immediately goes to zero because equity is replaced completely"
        ],
        correctAnswer: "WACC decreases because debt is cheaper than equity and interest is tax-deductible",
        explanation: "Under realistic conditions (with taxes), interest payments are tax-deductible, creating an interest tax shield. Because debt is lower cost than equity, increasing debt lowers the Weighted Average Cost of Capital (WACC) until distress costs dominate."
      },
      {
        id: "fin-q2",
        type: "multiple-choice",
        questionText: "Under which project evaluation scenario can the Internal Rate of Return (IRR) method lead to multiple rates of return or conflict with Net Present Value (NPV) decisions?",
        options: [
          "Projects with conventional cash flows (one outflow followed by only inflows)",
          "Projects with non-conventional cash flows (sign changes in net cash flows occur more than once)",
          "Independent projects of identical size and duration",
          "Perpetual cash flow streams with zero growth rate"
        ],
        correctAnswer: "Projects with non-conventional cash flows (sign changes in net cash flows occur more than once)",
        explanation: "Non-conventional cash flows (e.g., when a mine requires cleanup costs at the end, causing a final negative cash flow) result in multiple sign changes, leading to multiple mathematical roots for IRR. NPV is preferred here as it remains mathematically robust."
      },
      {
        id: "fin-q3",
        type: "short-answer",
        questionText: "What financial metric is calculated as current assets minus current liabilities?",
        correctAnswer: "Net Working Capital",
        explanation: "Net Working Capital (NWC) measures a firm's operational liquidity and short-term financial health."
      }
    ]
  },
  {
    id: "mba-marketing",
    title: "Marketing Strategy & Consumer Analytics",
    subject: "Marketing Principles",
    duration: 6, // in minutes
    description: "Covers psychographics, customer valuation formulas, and marketing mix allocation.",
    questions: [
      {
        id: "mkt-q1",
        type: "multiple-choice",
        questionText: "Segmenting a consumer market based on variables such as social class, lifestyle, personality traits, and values is referred to as:",
        options: [
          "Demographic segmentation",
          "Geographic segmentation",
          "Behavioral segmentation",
          "Psychographic segmentation"
        ],
        correctAnswer: "Psychographic segmentation",
        explanation: "Psychographics goes beyond demographics (age, gender, income) to study psychological attributes, offering deep insights into consumer motivations and brand preferences."
      },
      {
        id: "mkt-q2",
        type: "multiple-choice",
        questionText: "Which formula represents the standard simplified calculation of Customer Lifetime Value (CLV), where 'M' is constant annual margin, 'r' is retention rate, and 'd' is the discount rate?",
        options: [
          "CLV = M * (1 + d)",
          "CLV = M * (r / (1 + d - r))",
          "CLV = M * (r / (1 - d))",
          "CLV = M / r"
        ],
        correctAnswer: "CLV = M * (r / (1 + d - r))",
        explanation: "The standard margin multiplier formula CLV = M * [r / (1 + d - r)] accounts for the infinite horizon discounted cash flow of a customer based on their probability of retention and cost of capital."
      },
      {
        id: "mkt-q3",
        type: "short-answer",
        questionText: "Which of the traditional '4 Ps' of the marketing mix is directly associated with distribution channels, logistics, and retail coverage?",
        correctAnswer: "Place",
        explanation: "The 4 Ps are Product, Price, Place, and Promotion. 'Place' represents the channels, locations, and logistics required to get the product to the target customer."
      }
    ]
  }
];
