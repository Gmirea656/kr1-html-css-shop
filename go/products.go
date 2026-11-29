package main

// Данные каталога: те же 12 товаров, что и в js/data.js.

// Spec — одна характеристика товара (порядок строк важен, поэтому срез, а не map).
type Spec struct {
	Name  string
	Value string
}

// Product — товар каталога.
type Product struct {
	ID          int
	Name        string
	Type        string
	Price       int
	Discount    int // скидка в процентах
	InStock     bool
	IsNew       bool
	IsHit       bool
	Description string
	Specs       []Spec
}

// ProductTypes — подписи типов товаров.
var ProductTypes = map[string]string{
	"table":   "Настольная лампа",
	"floor":   "Торшер",
	"pendant": "Подвесной светильник",
}

// products — каталог.
var products = []Product{
	{
		ID:          1,
		Name:        "Торшер «Грань»",
		Type:        "floor",
		Price:       12400,
		Discount:    0,
		InStock:     true,
		IsNew:       true,
		IsHit:       false,
		Description: "Торшер на дубовой треноге с плиссированным абажуром в технике оригами. Мягкий рассеянный свет для гостиной и спальни.",
		Specs: []Spec{
			{Name: "Высота", Value: "155 см"},
			{Name: "Материал", Value: "дуб, текстиль"},
			{Name: "Цвет", Value: "молочный, натуральное дерево"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          2,
		Name:        "Лампа «Мрамор»",
		Type:        "table",
		Price:       8900,
		Discount:    0,
		InStock:     true,
		IsNew:       false,
		IsHit:       true,
		Description: "Настольная лампа на основании из натурального мрамора с латунной вставкой. У каждой лампы свой неповторимый рисунок камня.",
		Specs: []Spec{
			{Name: "Высота", Value: "55 см"},
			{Name: "Материал", Value: "мрамор, латунь, лён"},
			{Name: "Цвет", Value: "белый, винный мрамор"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          3,
		Name:        "Торшер «Арка»",
		Type:        "floor",
		Price:       15800,
		Discount:    15,
		InStock:     true,
		IsNew:       false,
		IsHit:       false,
		Description: "Дугообразный торшер с широким абажуром. Свет можно направить прямо над диваном или обеденным столом, а основание из камня держит конструкцию устойчиво.",
		Specs: []Spec{
			{Name: "Высота", Value: "200 см"},
			{Name: "Вылет дуги", Value: "150 см"},
			{Name: "Материал", Value: "сталь, камень, текстиль"},
			{Name: "Цоколь", Value: "E27, до 60 Вт"},
		},
	},
	{
		ID:          4,
		Name:        "Лампа «Верста»",
		Type:        "table",
		Price:       4900,
		Discount:    0,
		InStock:     true,
		IsNew:       false,
		IsHit:       true,
		Description: "Рабочая лампа в стиле середины прошлого века: хромированный шарнир, эмалированный плафон и устойчивая круглая база.",
		Specs: []Spec{
			{Name: "Высота", Value: "45 см"},
			{Name: "Материал", Value: "сталь, хром, эмаль"},
			{Name: "Цвет", Value: "оранжевый, хром"},
			{Name: "Цоколь", Value: "E14, до 40 Вт"},
		},
	},
	{
		ID:          5,
		Name:        "Светильник «Янтарь»",
		Type:        "pendant",
		Price:       6900,
		Discount:    0,
		InStock:     true,
		IsNew:       true,
		IsHit:       false,
		Description: "Подвесной светильник с глянцевым полусферическим плафоном янтарного цвета и белой внутренней поверхностью. Подвес на тонком хромированном штоке.",
		Specs: []Spec{
			{Name: "Диаметр", Value: "45 см"},
			{Name: "Длина подвеса", Value: "до 100 см"},
			{Name: "Материал", Value: "пластик, сталь"},
			{Name: "Цвет", Value: "янтарный, белый"},
			{Name: "Цоколь", Value: "E27, до 60 Вт"},
		},
	},
	{
		ID:          6,
		Name:        "Торшер «Тренога»",
		Type:        "floor",
		Price:       11200,
		Discount:    0,
		InStock:     true,
		IsNew:       false,
		IsHit:       true,
		Description: "Классический торшер на трёх деревянных ногах с абажуром из плотного льна. Подходит для скандинавского и современного интерьера.",
		Specs: []Spec{
			{Name: "Высота", Value: "150 см"},
			{Name: "Материал", Value: "бук, лён"},
			{Name: "Цвет", Value: "капучино, натуральное дерево"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          7,
		Name:        "Лампа «Капля»",
		Type:        "table",
		Price:       7400,
		Discount:    10,
		InStock:     true,
		IsNew:       false,
		IsHit:       false,
		Description: "Ретро-лампа с полусферическим плафоном из оранжевого акрила и хромированной ножкой в форме тюльпана. Включается шнурком.",
		Specs: []Spec{
			{Name: "Высота", Value: "42 см"},
			{Name: "Материал", Value: "акрил, хром"},
			{Name: "Цвет", Value: "оранжевый, хром"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          8,
		Name:        "Торшер «Игла»",
		Type:        "floor",
		Price:       8600,
		Discount:    0,
		InStock:     true,
		IsNew:       false,
		IsHit:       false,
		Description: "Лёгкий торшер на тонких перекрёстных опорах из чёрного металла с насыщенным красным абажуром. Яркий акцент в нейтральной комнате.",
		Specs: []Spec{
			{Name: "Высота", Value: "165 см"},
			{Name: "Материал", Value: "сталь, текстиль"},
			{Name: "Цвет", Value: "красный, чёрный"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          9,
		Name:        "Лампа «Колонна»",
		Type:        "table",
		Price:       10800,
		Discount:    0,
		InStock:     true,
		IsNew:       true,
		IsHit:       false,
		Description: "Цилиндрическое основание из белого мрамора с серыми прожилками и широкий льняной абажур. Лаконичная лампа для кабинета или спальни.",
		Specs: []Spec{
			{Name: "Высота", Value: "58 см"},
			{Name: "Материал", Value: "мрамор, лён"},
			{Name: "Цвет", Value: "белый мрамор, молочный"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          10,
		Name:        "Лампа «Лимон»",
		Type:        "table",
		Price:       3900,
		Discount:    20,
		InStock:     true,
		IsNew:       false,
		IsHit:       false,
		Description: "Яркая лампа с матовым жёлтым абажуром и квадратной ножкой. Добавит цвета на рабочий стол или прикроватную тумбу.",
		Specs: []Spec{
			{Name: "Высота", Value: "40 см"},
			{Name: "Материал", Value: "дерево, металл, текстиль"},
			{Name: "Цвет", Value: "жёлтый"},
			{Name: "Цоколь", Value: "E14, до 40 Вт"},
		},
	},
	{
		ID:          11,
		Name:        "Лампа «Гриб»",
		Type:        "table",
		Price:       6300,
		Discount:    0,
		InStock:     false,
		IsNew:       false,
		IsHit:       false,
		Description: "Плафон-купол из оранжевого пластика на зелёной литой основе. Модель в стиле 70-х, включается шнурком с шариком.",
		Specs: []Spec{
			{Name: "Высота", Value: "48 см"},
			{Name: "Материал", Value: "пластик, металл"},
			{Name: "Цвет", Value: "оранжевый, зелёный"},
			{Name: "Цоколь", Value: "E27, до 40 Вт"},
		},
	},
	{
		ID:          12,
		Name:        "Светильник «Купол»",
		Type:        "pendant",
		Price:       5800,
		Discount:    0,
		InStock:     true,
		IsNew:       true,
		IsHit:       false,
		Description: "Подвесной светильник с чёрным матовым куполом и золотистой отделкой внутри. Тёплое сияние лампы в стиле лофт над столом или барной стойкой.",
		Specs: []Spec{
			{Name: "Диаметр", Value: "40 см"},
			{Name: "Длина подвеса", Value: "до 120 см"},
			{Name: "Материал", Value: "сталь, эмаль"},
			{Name: "Цвет", Value: "чёрный, золото"},
			{Name: "Цоколь", Value: "E27, до 60 Вт"},
		},
	},
}
