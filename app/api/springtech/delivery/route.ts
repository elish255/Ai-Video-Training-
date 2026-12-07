import { NextRequest,NextResponse } from "next/server";
export const runtime="nodejs";
export async function POST(_req:NextRequest){return NextResponse.json({received:true});}
export async function GET(){return NextResponse.json({received:true});}
