import {describe,it,expect} from "vitest";
import {galleryText,MAX_GALLERY_BYTES} from "@/lib/domain/gallery";
import {avatarType} from "@/lib/domain/avatar";
describe("gallery upload validation",()=>{
  it("requires bounded title and description and trims whitespace",()=>{
    expect(galleryText("  Titolo  "," Descrizione ")).toEqual({title:"Titolo",description:"Descrizione"});
    for(const [a,b] of [[" ","test"],["test",""],["a".repeat(101),"test"],["test","a".repeat(1001)],[null,"test"]])expect(()=>galleryText(a,b)).toThrow();
  });
  it("accepts a photo at the limit and rejects even one extra byte",()=>{
    const bytes=new Uint8Array(MAX_GALLERY_BYTES+1);bytes.set([137,80,78,71,13,10,26,10]);
    expect(avatarType(bytes.slice(0,MAX_GALLERY_BYTES),MAX_GALLERY_BYTES).mime).toBe("image/png");
    expect(()=>avatarType(bytes,MAX_GALLERY_BYTES)).toThrow();
    expect(()=>avatarType(new TextEncoder().encode('<svg onload="alert(1)">'),MAX_GALLERY_BYTES)).toThrow();
  });
});
