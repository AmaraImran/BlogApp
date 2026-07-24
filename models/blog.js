const{Schema,model,models}=require('mongoose');

const blogSchema=new Schema({
    title:{type:String,required:true},
    body:{type:String,required:true},
    coverimage:{type:String},
    createdBy:{
        type:Schema.Types.ObjectId,
        ref:'user',
    },
    status:{
        type:String,
        enum:['pending_review','published','rejected'],
        default:'pending_review'
    },
    reviewFeedback:{
        type:String,
        default:''
    },
    reviewedBy:{
        type:Schema.Types.ObjectId,
        ref:'user'
    },
},{timestamps:true});
const blogModel=models.blog || model('blog',blogSchema);
module.exports=blogModel;