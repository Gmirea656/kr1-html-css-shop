// Накал: расчёты по каталогу на Go.
// Запуск из папки go/: go run .
package main

import (
	"fmt"
	"os"
	"text/tabwriter"
)

func main() {
	printReport(products[0])
	printTable(products)

	fmt.Println()
	fmt.Println("Поиск «торшер»:")
	printTable(SearchProducts(products, "торшер"))

	fmt.Println()
	fmt.Println("Сортировка «сначала дешевле»:")
	printTable(SortProducts(products, "price-asc")[:4])

	under := 5000
	fmt.Println()
	fmt.Println("Фильтр: в наличии, до 5 000 ₽:")
	printTable(FilterProducts(products, Filters{PriceTo: &under, InStockOnly: true}))
}

// printReport: отчёт по одному товару, как в консоли браузера на сайте.
func printReport(product Product) {
	status := GetProductStatus(product).Label

	if status == "" {
		status = "без статуса"
	}

	fmt.Println("Накал: отчёт по товарам")
	fmt.Println("Товар:         ", product.Name)
	fmt.Println("Цена:          ", FormatPrice(product.Price))
	fmt.Println("Скидка:        ", CalculateDiscount(product.Price, product.Discount), "₽")
	fmt.Println("Итоговая цена: ", FormatPrice(CalculateFinalPrice(product.Price, product.Discount)))
	fmt.Println("Статус:        ", status)
	fmt.Println("Описание:      ", GetShortDescription(product.Description, 100))
	fmt.Println("Сводка:        ", CreateProductSummary(product))
	fmt.Println()
}

// printTable: список товаров в виде таблицы.
func printTable(list []Product) {
	table := tabwriter.NewWriter(os.Stdout, 0, 0, 2, ' ', 0)

	fmt.Fprintln(table, "ID\tНазвание\tЦена\tИтого\tСтатус")

	for _, product := range list {
		status := GetProductStatus(product).Label

		if status == "" {
			status = "—"
		}

		fmt.Fprintf(table, "%d\t%s\t%s\t%s\t%s\n",
			product.ID,
			product.Name,
			FormatPrice(product.Price),
			FormatPrice(CalculateFinalPrice(product.Price, product.Discount)),
			status,
		)
	}

	table.Flush()
}
