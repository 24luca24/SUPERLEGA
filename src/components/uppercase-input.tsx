"use client";
import type {InputHTMLAttributes} from "react";
import {uppercaseIdentity} from "@/lib/domain/identity";
export function UppercaseInput(props:InputHTMLAttributes<HTMLInputElement>){
  return <input {...props} autoCapitalize="characters" spellCheck={false} onChange={(event)=>{
    const input=event.currentTarget,start=input.selectionStart,end=input.selectionEnd;
    const value=uppercaseIdentity(input.value);
    if(value!==input.value){const delta=value.length-input.value.length;input.value=value;if(start!==null&&end!==null)input.setSelectionRange(start+delta,end+delta);}
    props.onChange?.(event);
  }}/>;
}
