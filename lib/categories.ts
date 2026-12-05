export const zeCategories=['Cerveja Gelada','Chocolates','Chopp','Churrasco','Conveniência','Destilados','Drinks Prontos','Mercadinho','Refri e Energ','Salgadinhos','Sobremesas','Sorvetes','Sucos e Chás','Vinhos','Zero e Fit','Águas e Gelo'];
export const categories=[...zeCategories,'Tabacaria / Cigarros','Gelo / Carvão','Petiscos','Não alcoólicos','Energéticos','Bebidas prontas'];
export function normalizeCategory(category:string){return ['cerveja','cervejas','cerveja gelada'].includes(category.trim().toLocaleLowerCase('pt-BR'))?'Cerveja Gelada':category.trim()}
