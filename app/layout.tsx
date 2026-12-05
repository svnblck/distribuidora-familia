import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Distribuidora da Família | Produtos e entregas',description:'Produtos, preços e frete em um só lugar.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>}
