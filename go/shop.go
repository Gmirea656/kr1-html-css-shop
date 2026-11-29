package main

import (
	"fmt"
	"math"
	"sort"
	"strconv"
	"strings"
	"unicode/utf8"
)

// Статус товара: ключ (для оформления) и подпись.
type Status struct {
	Key   string
	Label string
}

// Фильтры каталога: nil у цены означает «без ограничения».
type Filters struct {
	Types       []string
	PriceFrom   *int
	PriceTo     *int
	InStockOnly bool
	OnSaleOnly  bool
}

// FormatPrice: 12400 -> «12 400 ₽» (как toLocaleString('ru-RU') в JavaScript).
func FormatPrice(price int) string {
	digits := strconv.Itoa(price)
	var parts []string

	for len(digits) > 3 {
		parts = append([]string{digits[len(digits)-3:]}, parts...)
		digits = digits[:len(digits)-3]
	}

	parts = append([]string{digits}, parts...)

	return strings.Join(parts, " ") + " ₽"
}

// CalculateDiscount: размер скидки в рублях.
func CalculateDiscount(price, discountPercent int) int {
	return int(math.Round(float64(price*discountPercent) / 100))
}

// CalculateFinalPrice: итоговая цена с учётом скидки.
func CalculateFinalPrice(price, discountPercent int) int {
	return price - CalculateDiscount(price, discountPercent)
}

// GetProductStatus: статус товара (наличие, скидка, новинка, хит).
func GetProductStatus(product Product) Status {
	switch {
	case !product.InStock:
		return Status{"unavailable", "Нет в наличии"}
	case product.Discount > 0:
		return Status{"discount", fmt.Sprintf("Скидка −%d%%", product.Discount)}
	case product.IsNew:
		return Status{"new", "Новинка"}
	case product.IsHit:
		return Status{"hit", "Хит"}
	}

	return Status{}
}

// CreateProductSummary: краткая сводка «Название: цена. Статус: …».
func CreateProductSummary(product Product) string {
	finalPrice := CalculateFinalPrice(product.Price, product.Discount)
	status := GetProductStatus(product).Label

	if status == "" {
		status = "В наличии"
		if !product.InStock {
			status = "Нет в наличии"
		}
	}

	return fmt.Sprintf("%s: %s. Статус: %s.", product.Name, FormatPrice(finalPrice), status)
}

// GetShortDescription: описание не длиннее maxLength символов (считаем руны, а не байты).
func GetShortDescription(text string, maxLength int) string {
	runes := []rune(text)

	if len(runes) <= maxLength {
		return text
	}

	cut := string(runes[:maxLength])

	// Если в начале есть законченное предложение, показываем его целиком.
	if end := strings.LastIndex(cut, ". "); end >= 0 && utf8.RuneCountInString(cut[:end]) > maxLength/2 {
		return cut[:end+1]
	}

	if space := strings.LastIndex(cut, " "); space >= 0 {
		cut = cut[:space]
	}

	return cut + "…"
}

// FilterProducts: фильтр по типу, цене (уже со скидкой), наличию и скидке.
func FilterProducts(list []Product, filters Filters) []Product {
	var result []Product

	for _, product := range list {
		finalPrice := CalculateFinalPrice(product.Price, product.Discount)

		typeOK := len(filters.Types) == 0 || contains(filters.Types, product.Type)
		fromOK := filters.PriceFrom == nil || finalPrice >= *filters.PriceFrom
		toOK := filters.PriceTo == nil || finalPrice <= *filters.PriceTo
		stockOK := !filters.InStockOnly || product.InStock
		saleOK := !filters.OnSaleOnly || product.Discount > 0

		if typeOK && fromOK && toOK && stockOK && saleOK {
			result = append(result, product)
		}
	}

	return result
}

// SearchProducts: каждое слово запроса должно встретиться в названии, описании или типе.
func SearchProducts(list []Product, query string) []Product {
	words := strings.Fields(strings.ToLower(query))

	if len(words) == 0 {
		return list
	}

	var result []Product

	for _, product := range list {
		text := strings.ToLower(product.Name + " " + product.Description + " " + ProductTypes[product.Type])
		found := true

		for _, word := range words {
			if !strings.Contains(text, word) {
				found = false
				break
			}
		}

		if found {
			result = append(result, product)
		}
	}

	return result
}

// SortProducts: возвращает новый срез, исходный порядок товаров не меняется.
func SortProducts(list []Product, mode string) []Product {
	sorted := append([]Product(nil), list...)
	price := func(p Product) int { return CalculateFinalPrice(p.Price, p.Discount) }

	switch mode {
	case "price-asc":
		sort.SliceStable(sorted, func(i, j int) bool { return price(sorted[i]) < price(sorted[j]) })
	case "price-desc":
		sort.SliceStable(sorted, func(i, j int) bool { return price(sorted[i]) > price(sorted[j]) })
	case "name":
		sort.SliceStable(sorted, func(i, j int) bool { return sorted[i].Name < sorted[j].Name })
	case "new":
		sort.SliceStable(sorted, func(i, j int) bool { return sorted[i].IsNew && !sorted[j].IsNew })
	}

	return sorted
}

func contains(list []string, value string) bool {
	for _, item := range list {
		if item == value {
			return true
		}
	}

	return false
}
